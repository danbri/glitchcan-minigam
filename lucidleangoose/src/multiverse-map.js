// The multiverse map (route #multiverse): every scene as a place on or around Earth and
// Titan, with the pocket places on a ring between them. A DOM and SVG overlay with no
// WebGL or WebGPU work: the world behind it is paused while it is open. One- or two-finger
// slide pans, pinch and the wheel zoom, a tap opens a place card, Go travels (the map
// flies to the place, then a fade). Places and their links: multiverse.js.
// Design: docs/multiverse-20261215.md.
import './multiverse-map.css'
import { createElement, X } from 'lucide'
import { BODIES, LAYOUT, clusterSites, mapFlight, mapSites, orthographic, siteOf } from './multiverse.js'

const SVG = 'http://www.w3.org/2000/svg'
const K_MAX = 9
const TAP_SLOP = 8

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue
    if (k === 'text') e.textContent = v
    else e.setAttribute(k, v === true ? '' : v)
  }
  e.append(...children.filter((c) => c != null))
  return e
}
function svg(tag, attrs = {}) {
  const e = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
  return e
}
const fmt = (v, pos, neg) => Math.abs(v).toFixed(2) + '° ' + (v >= 0 ? pos : neg)

/**
 * Mount the map. options:
 *   places()          { bodies, places } (multiverse.js multiversePlaces)
 *   current()         the route of the open scene (#london?...), or null
 *   travel(link)      open a place (sets the route hash)
 *   back()            close the map and return to the open scene
 *   thumb(place)      a picture URL for a place, or null
 *   reducedMotion()   true for jumps in place of flights and fades
 */
export function multiverseMap({ places, current, travel, back, thumb = () => null, reducedMotion }) {
  const still = () => reducedMotion?.() ?? !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  // ---- elements
  const backBtn = el('button', { type: 'button', class: 'mv-back', 'aria-label': 'Back to the scene' })
  backBtn.append(createElement(X, { 'aria-hidden': 'true' }))
  const jumps = ['earth', 'earth-1', 'pocket', 'titan'].map((b) =>
    el('button', { type: 'button', 'data-body': b, text: b === 'pocket' ? 'Pockets' : BODIES[b].name }),
  )
  const head = el(
    'header',
    { class: 'mv-head' },
    el('div', { class: 'mv-title' }, el('h2', { id: 'mv-title', text: 'Multiverse' }), el('p', { text: 'Every scene is a place · not to scale' })),
    el('nav', { class: 'mv-jumps', 'aria-label': 'Go to a body' }, ...jumps),
    backBtn,
  )
  const art = svg('svg', { class: 'mv-art', 'aria-hidden': 'true' })
  const world = svg('g')
  art.append(defs(), world)
  const markers = el('div', { class: 'mv-markers' })
  const stage = el('div', { class: 'mv-stage', tabindex: '0', 'aria-label': 'Map: slide to move, pinch or + and - to zoom' }, art, markers)
  const cardTitle = el('h3', { id: 'mv-card-title' })
  const cardWhere = el('p', { class: 'mv-where' })
  const cardList = el('div', { class: 'mv-list' })
  const cardClose = el('button', { type: 'button', class: 'mv-card-close', 'aria-label': 'Close' })
  cardClose.append(createElement(X, { 'aria-hidden': 'true' }))
  const card = el(
    'section',
    { class: 'mv-card', role: 'dialog', 'aria-labelledby': 'mv-card-title', hidden: true },
    el('div', { class: 'mv-card-head' }, el('div', {}, cardTitle, cardWhere), cardClose),
    cardList,
  )
  const status = el('p', { class: 'mv-status', role: 'status', 'aria-live': 'polite' })
  const root = el('section', { id: 'multiverse', class: 'mv', 'aria-labelledby': 'mv-title', hidden: true }, head, stage, card, status)
  const veil = el('div', { id: 'mv-veil', 'aria-hidden': 'true' })
  document.body.append(root, veil)

  function defs() {
    const d = svg('defs')
    const grad = (id, stops) => {
      const g = svg('radialGradient', { id, cx: '38%', cy: '32%', r: '75%' })
      for (const [o, c] of stops) g.append(svg('stop', { offset: o, 'stop-color': c }))
      d.append(g)
    }
    grad('mv-earth', [['0', '#6fb7e8'], ['0.55', '#2b6fa8'], ['1', '#0c2846']])
    grad('mv-earth-1', [['0', '#e86fd0'], ['0.55', '#5b2ba8'], ['1', '#1a0c46']])
    grad('mv-titan', [['0', '#f2c27b'], ['0.6', '#c98a46'], ['1', '#5d3518']])
    return d
  }

  // ---- the art: discs with graticules, the pocket ring, the portal lines
  let data = null,
    sites = []
  function graticule(body) {
    const L = LAYOUT[body],
      c = BODIES[body].centre
    const g = svg('g', { class: 'mv-grid' })
    const line = (pts) => {
      let d = '',
        pen = false
      for (const [lon, lat] of pts) {
        const o = orthographic(lon, lat, c.lon, c.lat)
        if (!o.front) {
          pen = false
          continue
        }
        d += (pen ? 'L' : 'M') + (L.x + o.x * L.r).toFixed(1) + ' ' + (L.y + o.y * L.r).toFixed(1)
        pen = true
      }
      if (d) g.append(svg('path', { d }))
    }
    for (let lat = -60; lat <= 60; lat += 30) line(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, lat]))
    for (let lon = -180; lon < 180; lon += 30) line(Array.from({ length: 37 }, (_, i) => [lon, -90 + i * 5]))
    return g
  }
  function drawArt() {
    world.replaceChildren()
    const E = LAYOUT.earth,
      T = LAYOUT.titan,
      P = LAYOUT.pocket
    // Travel lines: Earth to the pockets to Titan (the map's routes, not orbits).
    world.append(svg('path', { class: 'mv-route', d: `M${E.x} ${E.y + E.r} L${P.x} ${P.y - P.ry} M${P.x} ${P.y + P.ry} L${T.x} ${T.y - T.r}` }))
    world.append(svg('circle', { cx: E.x, cy: E.y, r: E.r, fill: 'url(#mv-earth)', class: 'mv-disc' }), graticule('earth'))
    // Earth -1 beside Earth, joined by a dashed mirror line (the two are the same data, east and west flipped).
    const M = LAYOUT['earth-1']
    world.append(svg('path', { class: 'mv-portal', d: `M${E.x + E.r} ${E.y} L${M.x - M.r} ${M.y}` }))
    world.append(svg('circle', { cx: M.x, cy: M.y, r: M.r, fill: 'url(#mv-earth-1)', class: 'mv-disc' }), graticule('earth-1'))
    world.append(svg('circle', { cx: T.x, cy: T.y, r: T.r + 10, class: 'mv-haze' }))
    world.append(svg('circle', { cx: T.x, cy: T.y, r: T.r, fill: 'url(#mv-titan)', class: 'mv-disc' }), graticule('titan'))
    world.append(svg('ellipse', { cx: P.x, cy: P.y, rx: P.rx, ry: P.ry, class: 'mv-ring' }))
    // A dashed line from each pocket place to the host world of its portal.
    for (const s of sites) {
      const host = s.places[0]?.host
      if (s.body !== 'pocket' || !host) continue
      const h = siteOf(sites, host)
      if (h) world.append(svg('path', { class: 'mv-portal', d: `M${s.x} ${s.y} L${h.x} ${h.y}` }))
    }
  }

  // ---- the camera of the map: centre (x, y) in map units, k pixels per unit
  let cam = { x: 0, y: 380, k: 0.5 }
  let size = { w: 390, h: 700 }
  const bounds = { x0: -260, x1: 640, y0: -250, y1: 900 }
  // The header covers the top HEAD px of the stage: the fitted map sits below it.
  const HEAD = 64
  const kFit = () => Math.min(size.w / (bounds.x1 - bounds.x0), (size.h - HEAD) / (bounds.y1 - bounds.y0))
  const clampK = (k) => Math.min(K_MAX, Math.max(kFit() * 0.6, k))
  const toScreen = (s) => [(s.x - cam.x) * cam.k + size.w / 2, (s.y - cam.y) * cam.k + size.h / 2]
  function fitAll() {
    const k = kFit()
    cam = { x: (bounds.x0 + bounds.x1) / 2, y: (bounds.y0 + bounds.y1) / 2 - HEAD / 2 / k, k }
  }
  function bodyView(body) {
    const L = LAYOUT[body]
    const r = body === 'pocket' ? Math.max(L.rx, L.ry * 2.2) : L.r + 50
    return { x: L.x, y: L.y, k: clampK((Math.min(size.w, size.h) * 0.46) / r) }
  }

  let frameReq = 0
  const schedule = () => {
    if (!frameReq) frameReq = requestAnimationFrame(render)
  }
  let signature = ''
  let currentSite = null
  function render() {
    frameReq = 0
    world.setAttribute('transform', `translate(${size.w / 2} ${size.h / 2}) scale(${cam.k}) translate(${-cam.x} ${-cam.y})`)
    const clusters = clusterSites(sites, toScreen)
    const sig = clusters.map((c) => c.sites.map((s) => s.id).join('+')).join('|')
    if (sig !== signature) {
      signature = sig
      markers.replaceChildren(...bodyLabels(), ...clusters.map(markerOf))
    }
    let i = 0
    for (const n of markers.children) {
      if (n.dataset.body) {
        const L = LAYOUT[n.dataset.body]
        const [x, y] = toScreen({ x: L.x, y: L.y + (n.dataset.body === 'pocket' ? 0 : L.r) })
        n.style.transform = `translate(${x}px, ${y}px)`
      } else {
        const c = clusters[i++]
        n.style.transform = `translate(${c.x}px, ${c.y}px)`
      }
    }
  }
  function bodyLabels() {
    return ['earth', 'earth-1', 'titan', 'pocket'].map((b) =>
      el('span', { class: 'mv-body-label', 'data-body': b, 'aria-hidden': 'true', text: b === 'pocket' ? 'Pocket places' : BODIES[b].name }),
    )
  }
  function markerOf(c) {
    const n = c.sites.reduce((a, s) => a + s.places.length, 0)
    const first = c.sites[0]
    const name = c.sites.length > 1 ? c.sites.map((s) => s.name).join(', ') : first.name
    const b = el('button', {
      type: 'button',
      class: 'mv-marker' + (c.sites.includes(currentSite) ? ' current' : '') + (first.orbit ? ' orbit' : '') + (c.sites.every((s) => s.far) ? ' far' : '') + ' ' + first.body,
      'aria-label': name + ': ' + n + (n === 1 ? ' place' : ' places') + (c.sites.includes(currentSite) ? ' (you are here)' : ''),
    })
    b.append(el('i', { 'aria-hidden': 'true' }), el('span', { text: c.sites.length > 1 ? first.name + ' +' + (c.sites.length - 1) : first.name }))
    if (n > 1) b.append(el('b', { 'aria-hidden': 'true', text: String(n) }))
    b.onclick = () => {
      if (suppressClick) return
      if (c.sites.length > 1 && cam.k < K_MAX * 0.9) {
        // Part a cluster: fly in to the middle of its sites.
        const x = c.sites.reduce((a, s) => a + s.x, 0) / c.sites.length
        const y = c.sites.reduce((a, s) => a + s.y, 0) / c.sites.length
        fly({ x, y, k: clampK(cam.k * 3) })
      } else showCard(c.sites)
    }
    return b
  }

  // ---- flights of the map camera (jumps with reduced motion)
  let flight = 0
  function fly(to, ms) {
    cancelAnimationFrame(flight)
    if (still()) {
      cam = to
      schedule()
      return Promise.resolve()
    }
    const path = mapFlight(cam, to, Math.min(size.w, size.h))
    const far = Math.hypot(to.x - cam.x, to.y - cam.y) * Math.min(cam.k, to.k)
    const length = ms ?? Math.min(1400, 450 + far * 0.9)
    const t0 = performance.now()
    return new Promise((resolve) => {
      const step = (t) => {
        const u = Math.min(1, (t - t0) / length)
        cam = path(u)
        render()
        if (u < 1) flight = requestAnimationFrame(step)
        else resolve()
      }
      flight = requestAnimationFrame(step)
    })
  }
  jumps.forEach((b) => (b.onclick = () => fly(bodyView(b.dataset.body))))

  // ---- the card of a site (or of a cluster that cannot zoom further)
  function showCard(list) {
    const ps = list.flatMap((s) => s.places)
    const s = list[0]
    cardTitle.textContent = list.length > 1 ? list.map((x) => x.name).join(' · ') : s.name
    const body = BODIES[s.body]
    cardWhere.textContent =
      s.body === 'pocket'
        ? 'Pocket place' + (ps[0]?.host ? ' · portal in ' + (data.places.find((p) => p.id === ps[0].host)?.name ?? ps[0].host) : ' · reached from this map')
        : body.name + ' · ' + fmt(s.lat, 'N', 'S') + ', ' + fmt(s.lon, 'E', 'W') + ' · ' + body.crs + (s.approximate ? ' · nominal' : '') + (s.far ? ' · far side' : '')
    cardList.replaceChildren()
    let group = null
    for (const p of ps) {
      if (p.group && p.group !== group) {
        group = p.group
        cardList.append(el('h4', { text: group }))
      }
      const go = el('button', { type: 'button', class: 'mv-place' + (p.current ? ' current' : '') })
      const src = thumb(p)
      if (src) go.append(el('img', { src, alt: '', loading: 'lazy' }))
      go.append(el('span', {}, el('strong', { text: p.name }), el('small', { text: [p.place, p.note].filter(Boolean).join(' · ') })))
      go.setAttribute('aria-label', 'Go to ' + p.name + (p.place ? ', ' + p.place : ''))
      go.onclick = () => go_(p, s)
      cardList.append(go)
    }
    card.hidden = false
    cardList.scrollTop = 0
    cardList.querySelector('button')?.focus({ preventScroll: true })
  }
  const hideCard = () => {
    card.hidden = true
  }
  cardClose.onclick = hideCard

  // ---- travel: fly to the site, fade, then open the place's link
  let travelling = false
  async function go_(p, s) {
    if (travelling) return
    travelling = true
    hideCard()
    status.textContent = 'Travelling to ' + p.name + '…'
    try {
      await fly({ x: s.x, y: s.y, k: clampK(Math.max(cam.k, kFit() * 2.2)) })
      if (!still()) {
        veil.classList.add('on')
        await new Promise((r) => setTimeout(r, 320))
      } else veil.classList.add('on', 'still')
      travel(p.link)
    } finally {
      travelling = false
    }
  }

  // ---- gestures: one or two fingers slide, two pinch, the wheel zooms, keys pan and zoom
  const pointers = new Map()
  let gesture = null
  let suppressClick = false
  const centroid = () => {
    const ps = [...pointers.values()]
    return [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length]
  }
  const spread = () => {
    const ps = [...pointers.values()]
    return ps.length > 1 ? Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]) : 0
  }
  const local = (e) => {
    const r = stage.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  function zoomAt(k, [sx, sy]) {
    const k1 = clampK(k)
    // Keep the map point under (sx, sy) in place.
    const mx = cam.x + (sx - size.w / 2) / cam.k,
      my = cam.y + (sy - size.h / 2) / cam.k
    cam = { x: mx - (sx - size.w / 2) / k1, y: my - (sy - size.h / 2) / k1, k: k1 }
  }
  function begin() {
    gesture = { c: centroid(), d: spread(), cam: { ...cam }, moved: gesture?.moved ?? false, start: centroid() }
  }
  stage.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(flight)
    pointers.set(e.pointerId, local(e))
    if (pointers.size === 1) suppressClick = false
    begin()
  })
  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return
    pointers.set(e.pointerId, local(e))
    const c = centroid()
    if (!gesture.moved && Math.hypot(c[0] - gesture.start[0], c[1] - gesture.start[1]) < TAP_SLOP && pointers.size === 1) return
    if (!gesture.moved) {
      gesture.moved = true
      suppressClick = true
      try {
        stage.setPointerCapture(e.pointerId)
      } catch {}
    }
    const g = gesture
    let k = g.cam.k
    if (pointers.size > 1 && g.d > 0) k = clampK(g.cam.k * (spread() / g.d))
    // The map point under the gesture's first centroid follows the fingers.
    const mx = g.cam.x + (g.c[0] - size.w / 2) / g.cam.k,
      my = g.cam.y + (g.c[1] - size.h / 2) / g.cam.k
    cam = { x: mx - (c[0] - size.w / 2) / k, y: my - (c[1] - size.h / 2) / k, k }
    schedule()
  })
  const end = (e) => {
    if (!pointers.delete(e.pointerId)) return
    if (pointers.size) begin()
    else gesture = null
  }
  stage.addEventListener('pointerup', end)
  stage.addEventListener('pointercancel', end)
  // A click that ends a slide is not a tap.
  stage.addEventListener(
    'click',
    (e) => {
      if (suppressClick) {
        e.stopPropagation()
        e.preventDefault()
        suppressClick = false
      }
    },
    true,
  )
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      cancelAnimationFrame(flight)
      zoomAt(cam.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), local(e))
      schedule()
    },
    { passive: false },
  )
  stage.addEventListener('keydown', (e) => {
    const step = 60 / cam.k
    const pan = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
    if (pan) {
      cam = { ...cam, x: cam.x + pan[0], y: cam.y + pan[1] }
    } else if (e.key === '+' || e.key === '=') zoomAt(cam.k * 1.4, [size.w / 2, size.h / 2])
    else if (e.key === '-' || e.key === '_') zoomAt(cam.k / 1.4, [size.w / 2, size.h / 2])
    else return
    e.preventDefault()
    schedule()
  })
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    if (!card.hidden) hideCard()
    else back()
  })
  backBtn.onclick = () => back()
  const resize = () => {
    const r = stage.getBoundingClientRect()
    size = { w: Math.max(1, r.width), h: Math.max(1, r.height) }
    art.setAttribute('width', size.w)
    art.setAttribute('height', size.h)
    schedule()
  }
  new ResizeObserver(resize).observe(stage)

  function open() {
    data = places()
    sites = mapSites(data)
    const route = current()
    currentSite = route ? siteOf(sites, route) : null
    for (const p of data.places) p.current = !!route && p.route === String(route).replace(/^#/, '').split('?')[0]
    signature = ''
    drawArt()
    root.hidden = false
    veil.classList.remove('on', 'still')
    resize()
    fitAll()
    const here = currentSite ? currentSite.name : null
    backBtn.setAttribute('aria-label', here ? 'Back to ' + here : 'Close the map')
    status.textContent = sites.length + ' sites, ' + data.places.length + ' places.' + (here ? ' You are at ' + here + '.' : '')
    render()
    stage.focus({ preventScroll: true })
  }
  function close() {
    hideCard()
    root.hidden = true
  }
  /** After a scene has loaded: lift the fade. */
  function arrived() {
    if (!veil.classList.contains('on')) return
    if (still()) veil.classList.remove('on', 'still')
    else requestAnimationFrame(() => veil.classList.remove('on'))
  }
  return {
    open,
    close,
    arrived,
    isOpen: () => !root.hidden,
    /** For tests and captures: the map camera, the sites on screen and their clusters. */
    state: () => ({ cam: { ...cam }, size: { ...size }, clusters: clusterSites(sites, toScreen).map((c) => ({ x: c.x, y: c.y, sites: c.sites.map((s) => s.id) })) }),
    fly,
    showSite: (id) => {
      const s = sites.find((x) => x.id === id)
      if (s) showCard([s])
      return !!s
    },
    root,
  }
}
