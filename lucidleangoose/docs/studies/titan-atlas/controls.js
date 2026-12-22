// The study is also served on its own. Keep the gesture guards local to this document.
function protectGestures() {
  for (const type of ['touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'gestureend', 'wheel']) {
    document.addEventListener(
      type,
      (event) => {
        const pinch = type === 'wheel' ? event.ctrlKey : !event.touches || event.touches.length > 1
        // Otherwise a fast swipe can consume the next tap as a stop-scroll gesture.
        const swipe = type === 'touchmove' && event.target.closest?.('canvas, #pilot, [data-lift]')
        if ((pinch || swipe) && event.cancelable) event.preventDefault()
      },
      { capture: true, passive: false },
    )
  }
  for (const type of ['selectstart', 'contextmenu', 'dragstart']) {
    document.addEventListener(
      type,
      (event) => {
        if (event.target.closest?.('button, canvas, #pilot')) event.preventDefault()
      },
      { capture: true },
    )
  }
}

function height(h) {
  if (h >= 1000) return Math.round(h / 1000).toLocaleString('en-GB') + ' km'
  if (h < 1) return Math.round(h * 100) + ' cm'
  return h.toFixed(h < 10 ? 1 : 0) + ' m'
}

export function bind({ title, sites, jump, tour, takeover, turn, move, pick }) {
  protectGestures()
  const $ = (s) => document.querySelector(s)
  const canvas = $('canvas'),
    loader = $('main'),
    pilot = $('#pilot'),
    knob = $('#knob')
  const views = [...document.querySelectorAll('[data-view]')]
  const atlasViews = views.map((b) => [b.dataset.view, b.textContent])
  const marketViews = [
    ['lanterns', 'Wide'],
    ['land', 'Square'],
    ['gate', 'Close'],
  ]
  let market, still
  const altitudeText = $('#height'),
    sensor = $('#sense'),
    hint = $('#hint')
  const flightHint = hint.textContent
  const keys = new Set(),
    pointers = new Map(),
    lifts = new Map()
  let padX = 0,
    padY = 0,
    stickId = null,
    drag = false
  let mode,
    view,
    panel,
    failed = false

  $('#name').textContent = title
  document.title = title + ' · Titan Atlas'
  for (const { id, name } of sites) {
    const link = document.createElement('a')
    link.href = '?site=' + encodeURIComponent(id) + (id === 'market' ? '' : '&view=orbit')
    link.textContent = name
    if (name === title) link.setAttribute('aria-current', 'location')
    $('#sites').append(link)
  }
  const query = new URLSearchParams(location.search)
  for (const key of ['lat', 'lon']) {
    if (query.has(key)) $('form').elements[key].value = query.get(key)
  }

  function closePanel() {
    if (!panel) return
    panel.hidden = true
    const button = $('[aria-controls="' + panel.id + '"]')
    button.setAttribute('aria-expanded', 'false')
    if (panel.contains(document.activeElement)) button.focus({ preventScroll: true })
    panel = null
  }
  for (const button of document.querySelectorAll('[aria-controls]')) {
    button.onclick = () => {
      const next = document.getElementById(button.getAttribute('aria-controls'))
      const open = next.hidden
      closePanel()
      if (open) {
        reset()
        panel = next
        panel.hidden = false
        button.setAttribute('aria-expanded', 'true')
        panel.querySelector('a')?.focus({ preventScroll: true })
      }
    }
  }
  for (const button of views)
    button.onclick = () => {
      closePanel()
      jump(button.dataset.view)
    }
  $('#tour').onclick = () => {
    closePanel()
    tour()
  }

  function stick(e) {
    const r = pilot.getBoundingClientRect()
    const x = e ? e.clientX - r.left - r.width / 2 : 0
    const y = e ? e.clientY - r.top - r.height / 2 : 0
    const k = Math.max(32, Math.hypot(x, y))
    padX = x / k
    padY = -y / k
    knob.style.transform = 'translate(' + padX * 30 + 'px,' + -padY * 30 + 'px)'
  }
  pilot.onpointerdown = (e) => {
    if (stickId !== null) return
    closePanel()
    stickId = e.pointerId
    pilot.setPointerCapture(stickId)
    stick(e)
  }
  pilot.onpointermove = (e) => {
    if (e.pointerId === stickId) stick(e)
  }
  pilot.onlostpointercapture = (e) => {
    if (e.pointerId === stickId) {
      stickId = null
      stick(null)
    }
  }

  function fly(forward, side, rise, dt, boost = 1) {
    if (mode !== 'free') takeover()
    move(forward, side, rise, dt, boost)
  }
  for (const button of document.querySelectorAll('[data-lift]')) {
    const direction = Number(button.dataset.lift)
    const hold = { pointerId: null, polled: false }
    button.onpointerdown = (e) => {
      closePanel()
      button.setPointerCapture(e.pointerId)
      hold.pointerId = e.pointerId
      hold.polled = false
      lifts.set(direction, hold)
    }
    button.onlostpointercapture = (e) => {
      if (hold.pointerId === e.pointerId) lifts.delete(direction)
    }
    // Include short taps between frames and keyboard or assistive activation.
    button.onclick = (e) => {
      if (e.detail === 0 || !hold.polled) fly(0, 0, direction, 0.1)
    }
  }

  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    // A tap to dismiss a panel must not also stop the flight.
    drag = pointers.size > 0 || !!panel
    closePanel()
    pointers.set(e.pointerId, e)
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId)
    if (!prev) return
    if (pointers.size > 1) {
      pointers.set(e.pointerId, e)
      return
    }
    const dx = e.clientX - prev.clientX,
      dy = prev.clientY - e.clientY
    if (!drag && Math.hypot(dx, dy) < 3) return
    drag = true
    pointers.set(e.pointerId, e)
    if (dx || dy) turn(dx * 0.004, dy * 0.004)
  }
  canvas.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || drag) return
    if (mode !== 'free') takeover()
    else if (view === 'orbit') pick?.(e.clientX, e.clientY)
  }
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (!e.ctrlKey && e.deltaY && !panel)
        fly(-Math.sign(e.deltaY), 0, 0, Math.min(0.33, Math.abs(e.deltaY) * 0.002))
    },
    { passive: false },
  )

  window.addEventListener('keydown', (e) => {
    if (failed || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Escape') {
      if (panel) closePanel()
      else takeover()
      return
    }
    if (e.target.closest?.('input') || panel) return
    if (e.key.startsWith('Arrow')) e.preventDefault()
    keys.add(e.key.toLowerCase())
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  function reset() {
    keys.clear()
    lifts.clear()
    pointers.clear()
    stickId = null
    stick(null)
  }
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
  const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b))

  return {
    destination(site) {
      $('#name').textContent = site.name
      document.title = site.name + ' · Titan Atlas'
      for (const a of $('#sites').querySelectorAll('a')) {
        if (a.textContent === site.name) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      }
      for (const key of ['lat', 'lon']) $('form').elements[key].value = site[key].toFixed(8)
    },
    poll(dt) {
      if (failed || panel) return
      const forward = axis('w', 's') + padY
      const side = axis('d', 'a') + padX
      const rise = axis('e', 'q') + Number(lifts.has(1)) - Number(lifts.has(-1))
      for (const hold of lifts.values()) hold.polled = true
      const yaw = axis('arrowright', 'arrowleft'),
        pitch = axis('arrowup', 'arrowdown')
      if (forward || side || rise) fly(forward, side, rise, dt, keys.has('shift') ? 4 : 1)
      if (yaw || pitch) turn(yaw * 1.3 * dt, pitch * 1.3 * dt)
    },
    update(state) {
      if (failed) return
      if (!loader.hidden) loader.hidden = true
      const text = height(state.altitude)
      if (altitudeText.textContent !== text) altitudeText.textContent = text
      if (sensor.textContent !== state.sense) sensor.textContent = state.sense || ''
      if (mode === state.mode && view === state.view && market === state.market && still === state.still)
        return
      market = state.market
      still = state.still
      $('#market-views').hidden = !market
      views.forEach((button, i) => {
        const [key, label] = (market ? marketViews : atlasViews)[i]
        button.dataset.view = key
        button.textContent = label
      })
      mode = state.mode
      view = state.view
      for (const button of views) button.setAttribute('aria-pressed', button.dataset.view === view)
      $('#tour span').textContent = market
        ? still
          ? 'Play'
          : 'Pause'
        : mode === 'tour'
          ? 'Pause'
          : mode === 'paused'
            ? 'Resume'
            : 'Fly descent'
      $('#tour path').setAttribute(
        'd',
        mode === 'tour' || (market && !still) ? 'M3 1H7V15H3ZM10 1H14V15H10Z' : 'M2 1L15 8 2 15Z',
      )
      hint.toggleAttribute('data-orbit', view === 'orbit')
      hint.textContent = view === 'orbit' ? 'Drag to rotate · Tap to land' : flightHint
      hint.hidden = market || !view || mode !== 'free'
    },
    fail(message) {
      failed = true
      closePanel()
      reset()
      for (const node of document.querySelectorAll('header, footer, aside')) node.hidden = true
      loader.className = 'error'
      $('main small').textContent = 'Titan Atlas · WebGPU unavailable'
      $('#error').textContent = message?.message || String(message)
      $('#error').hidden = false
      $('main a').hidden = false
      loader.hidden = false
    },
  }
}
