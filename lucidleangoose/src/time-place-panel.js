// The "Time and place" sheet: date, time and the sun events at the place under
// the view, the lighting looks, search over places and views, go to a latitude
// and longitude, height from street to orbit, saved shots per world, and a link
// to the view. Every change goes through the world tools (webmcp-world.js call(),
// as the person). Opened from the clock button in the top bar; a long press on
// it (or ?dev) opens the Tools panel. Design and URL forms: docs/controls-20261215.md.
import './time-place-panel.css'
import { createElement, Clock3, Redo2, Undo2, X } from 'lucide'
import { scrubNumber } from './scalar-scrub.js'
import { isoUtc, LIGHTING } from './engine/time-systems.js'
import {
  EVENTS,
  EVENT_LABEL,
  SLIDER_STEPS,
  formatHeight,
  heightRange,
  heightToSlider,
  placeZone,
  readShare,
  shareFromView,
  shareHash,
  shotsOf,
  sliderToHeight,
  sunEvents,
  wallParts,
  dayStart,
  pitchForHeight,
} from './time-place.js'

const TITAN_DAY_MS = 15.945 * 864e5
// A free camera for worlds whose default view follows a character (go_to refuses to move it).
const FREE_VIEW = { moglob: { world: 'moglob', view: 'aerial' }, london: { world: 'london' } }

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
const icon = (node) => createElement(node, { 'aria-hidden': 'true' })
const pressed = (b, on) => b.setAttribute('aria-pressed', on ? 'true' : 'false')
const message = (e) => String(e?.message || e)

/**
 * Mount the sheet. options:
 *   tools()        the world tools (window.lucidGoose.tools)
 *   worldId()      the id of the open world
 *   geoOf(id)      GEO_WORLDS[id] or undefined
 *   saveView()     save the view with the credit strip (the Sources panel's button)
 *   openTools()    open the Tools panel
 *   dev            show the Tools button in the sheet
 */
export function timePlacePanel({ tools, worldId, geoOf, saveView, openTools, dev = false }) {
  const call = (name, args = {}) => tools().call(name, args)
  // ---- the opener: a clock in the top bar, before Settings
  const opener = el('button', {
    type: 'button',
    id: 'time-place-open',
    class: 'glass',
    'aria-haspopup': 'dialog',
    'aria-controls': 'time-place',
    'aria-expanded': 'false',
    'aria-label': 'Time and place',
    title: 'Time and place (long press: Tools)',
  })
  opener.append(icon(Clock3))
  const bar = document.querySelector('#scene-header .tools')
  bar?.insertBefore(opener, document.querySelector('#settings'))

  // ---- the sheet
  const status = el('p', { class: 'tp-status', role: 'status', 'aria-live': 'polite' })
  // The bar of the node editor (node-editor.css .ne-header): title, undo, redo, and a mint Done.
  const close = el('button', { type: 'button', class: 'tp-apply', text: 'Done', 'aria-label': 'Done: close time and place' })
  const undoBtn = el('button', { type: 'button', class: 'tp-icon', 'aria-label': 'Undo', title: 'Undo', disabled: true })
  undoBtn.append(icon(Undo2))
  const redoBtn = el('button', { type: 'button', class: 'tp-icon', 'aria-label': 'Redo', title: 'Redo', disabled: true })
  redoBtn.append(icon(Redo2))
  const shots = el('div', { class: 'tp-shots', role: 'group', 'aria-label': 'Saved shots' })
  const tabs = ['Time', 'Place', 'Share'].map((name) =>
    el('button', {
      type: 'button',
      role: 'tab',
      id: 'tp-tab-' + name.toLowerCase(),
      'aria-controls': 'tp-' + name.toLowerCase(),
      'aria-selected': 'false',
      tabindex: '-1',
      text: name,
    }),
  )
  const tablist = el('div', { class: 'tp-tabs ne-views', role: 'tablist', 'aria-label': 'Time, place or share' }, ...tabs)
  const panel = (name) =>
    el('section', { role: 'tabpanel', id: 'tp-' + name, 'aria-labelledby': 'tp-tab-' + name, class: 'tp-panel', hidden: true })

  // Time
  const date = el('input', { type: 'date', 'aria-label': 'Date', class: 'tp-date' })
  const clock = el('input', { type: 'time', step: '60', 'aria-label': 'Time', class: 'tp-clock' })
  const zonePlace = el('button', { type: 'button', 'aria-pressed': 'true', text: 'Local' })
  const zoneUtc = el('button', { type: 'button', 'aria-pressed': 'false', text: 'UTC' })
  const zoneSeg = el('div', { class: 'tp-seg ne-views', role: 'group', 'aria-label': 'Clock shown' }, zonePlace, zoneUtc)
  const scrub = el('input', { type: 'range', min: '0', max: '1439', step: '1', class: 'tp-scrub', 'aria-label': 'Time of day' })
  const readout = el('output', { class: 'tp-readout' })
  const events = el('div', { class: 'tp-events', role: 'group', 'aria-label': 'Sun at the place in view' })
  const looks = el('div', { class: 'tp-looks', role: 'group', 'aria-label': 'Lighting' })
  const noClock = el('p', { class: 'tp-none', hidden: true, text: 'This world has no clock and no time of day.' })
  const timeBody = el(
    'div',
    { class: 'tp-time-body' },
    el('div', { class: 'tp-row' }, date, clock),
    el('div', { class: 'tp-scrub-row' }, scrub, el('div', { class: 'tp-row' }, readout, zoneSeg)),
    events,
    looks,
  )
  const timePanel = panel('time')
  timePanel.append(timeBody, noClock)

  // Place
  const search = el('input', {
    type: 'search',
    class: 'tp-search',
    placeholder: 'Search places and views',
    'aria-label': 'Search places and views',
    autocomplete: 'off',
    enterkeyhint: 'search',
  })
  const results = el('ul', { class: 'tp-results', 'aria-label': 'Places found' })
  const views = el('div', { class: 'tp-views', role: 'group', 'aria-label': 'Views of this world' })
  // The camera as a node card (node-editor.css .ne-node): number fields that take typing, or a drag up
  // and down (scalar-scrub.js, as the editor's Value, Min and Max) with the view moving live.
  const number = (label, min, max, step = 'any') =>
    el('input', { type: 'number', inputmode: 'decimal', min: String(min), max: String(max), step, 'aria-label': label, autocomplete: 'off' })
  const lat = number('Latitude, degrees north', -90, 90)
  const lon = number('Longitude, degrees east', -180, 180)
  const heading = number('Heading, degrees from north', 0, 360)
  const pitch = number('Pitch, degrees down', 5, 89)
  const row = (name, input, unit) =>
    el('label', { class: 'tp-slot' }, el('span', { text: name }), el('span', { class: 'tp-value' }, input, unit ? el('small', { text: unit }) : null))
  const latRow = row('Latitude', lat, '°')
  const lonRow = row('Longitude', lon, '°')
  const angles = [row('Heading', heading, '°'), row('Pitch', pitch, '°')]
  const latlon = el(
    'div',
    { class: 'tp-card', role: 'group', 'aria-labelledby': 'tp-camera-title' },
    el('div', { class: 'tp-card-head' }, el('span', { id: 'tp-camera-title', text: 'Camera' }), el('small', { text: 'Point · WGS 84' })),
    latRow,
    lonRow,
    ...angles,
  )
  const heightValue = el('output', { class: 'tp-height-value' })
  const height = el('input', { type: 'range', min: '0', max: String(SLIDER_STEPS), step: '1', 'aria-label': 'Height' })
  const heightRow = el(
    'div',
    { class: 'tp-height' },
    el('div', { class: 'tp-height-label' }, el('span', { text: 'Street' }), heightValue, el('span', { text: 'Orbit' })),
    height,
  )
  const placePanel = panel('place')
  placePanel.append(search, results, views, latlon, heightRow)

  // Share
  const url = el('input', { type: 'text', readonly: true, class: 'tp-url', 'aria-label': 'Link to this view' })
  const shareBtn = el('button', { type: 'button', text: 'Share' })
  const copyBtn = el('button', { type: 'button', text: 'Copy link' })
  const saveBtn = el('button', { type: 'button', text: 'Save view with credits' })
  const toolsBtn = el('button', { type: 'button', text: 'Tools', hidden: !dev })
  const sharePanel = panel('share')
  sharePanel.append(
    url,
    el('div', { class: 'tp-actions' }, shareBtn, copyBtn, saveBtn, toolsBtn),
    el('p', { class: 'tp-note', text: 'The link opens this world at this place and time.' }),
  )

  const dialog = el(
    'dialog',
    { id: 'time-place', class: 'tp-sheet', 'aria-labelledby': 'tp-title' },
    el('div', { class: 'tp-bar' }, el('h2', { id: 'tp-title', text: 'Time and place' }), undoBtn, redoBtn, close),
    shots,
    tablist,
    timePanel,
    placePanel,
    sharePanel,
    status,
  )
  document.body.append(dialog)

  // ---- state
  let view = null // the last get_view
  let id = null
  let zoneMode = 'place'
  let instant = Date.now()
  let tab = 'time'
  let returnTo = opener

  const say = (text, bad = false) => {
    status.textContent = text
    status.classList.toggle('bad', bad)
  }
  const isTitan = () => view?.body === 'titan'
  const placeOf = () =>
    isTitan()
      ? view?.eye?.lon != null
        ? { lon: view.eye.lon, lat: view.eye.lat }
        : null
      : view?.target?.lon != null
        ? { lon: view.target.lon, lat: view.target.lat }
        : null
  const zoneOf = () => {
    if (isTitan() || zoneMode === 'utc') return { zone: 'UTC', nominal: false }
    const p = placeOf()
    return p ? placeZone(p.lon, p.lat) : { zone: 'UTC', nominal: false }
  }

  async function goTo(args) {
    try {
      return await call('go_to', args)
    } catch (e) {
      const free = FREE_VIEW[worldId()]
      if (!free || !/follows/.test(message(e))) throw e
      // The view follows a character: open the world's free view, then move.
      await call('go_to', free)
      return call('go_to', args)
    }
  }
  // Wait for a go_to glide to end (get_view motion), at most 8 s.
  async function settle() {
    for (let i = 0; i < 40; i++) {
      let v
      try {
        v = await call('get_view')
      } catch {
        return
      }
      if (v?.motion !== 'moving') return
      await new Promise((r) => setTimeout(r, 200))
    }
  }
  async function readView() {
    id = worldId()
    try {
      view = await call('get_view')
    } catch {
      view = null
    }
    const t = view?.time
    const ms = t?.instant_ms ?? (t?.instant ? Date.parse(t.instant) : NaN)
    if (Number.isFinite(ms)) instant = ms
    return view
  }

  // ---- time
  function drawTime() {
    const titan = isTitan()
    const has = !!view?.time || titan
    timeBody.hidden = !has
    noClock.hidden = has
    if (!has) return
    zoneSeg.hidden = titan
    const { zone, nominal } = zoneOf()
    zonePlace.textContent = 'Local'
    zonePlace.title = nominal ? zone + ' (nominal, from the longitude)' : zone
    pressed(zonePlace, zoneMode === 'place')
    pressed(zoneUtc, zoneMode === 'utc')
    const w = wallParts(instant, zone)
    date.value = w.date
    clock.value = w.time
    if (titan) {
      // One Titan solar day (15.9 Earth days) from 00:00 UTC of the date.
      scrub.max = '1000'
      scrub.value = String(Math.round(((instant - dayStart(w.date, 'UTC')) / TITAN_DAY_MS) * 1000))
      scrub.setAttribute('aria-label', 'Time of the Titan day')
    } else {
      scrub.max = '1439'
      scrub.value = String(w.minutes)
      scrub.setAttribute('aria-label', 'Time of day')
    }
    // Sun events: the day of the place, in the place's zone; shown in the chosen zone.
    events.replaceChildren()
    const p = placeOf()
    if (!titan && p) {
      const local = placeZone(p.lon, p.lat).zone
      const ev = sunEvents(wallParts(instant, local).date, local, p.lon, p.lat)
      for (const name of EVENTS) {
        const at = name === 'now' ? null : ev[name]
        const b = el('button', { type: 'button', 'data-event': name, disabled: name !== 'now' && at == null })
        b.append(el('span', { text: EVENT_LABEL[name] }), el('small', { text: at == null ? (name === 'now' ? '' : '—') : wallParts(at, zone).time }))
        b.onclick = () => {
          checkpoint()
          setInstant(name === 'now' ? Date.now() : at, EVENT_LABEL[name])
        }
        events.append(b)
      }
    } else if (titan) {
      const b = el('button', { type: 'button', 'data-event': 'now' }, el('span', { text: 'Now' }), el('small', { text: '' }))
      b.onclick = () => {
        checkpoint()
        setInstant(Date.now(), 'Now')
      }
      events.append(b)
    }
    // Looks: day and night; dusk and snow in Drift City.
    const names = titan ? LIGHTING : (geoOf(id)?.looks ?? ['day', 'night'])
    looks.replaceChildren(
      ...names.map((n) => {
        const b = el('button', { type: 'button', 'aria-pressed': view?.time?.look === n ? 'true' : 'false', text: n[0].toUpperCase() + n.slice(1) })
        b.onclick = () => setLook(n)
        return b
      }),
    )
    readout.value = readoutText(view?.time)
  }
  function readoutText(t) {
    const { zone, nominal } = zoneOf()
    if (!t) return ''
    if (t.instant == null) return 'Lighting: ' + (t.look ?? t.value)
    const parts = [wallParts(instant, zone).time + ' ' + (nominal ? zone + '*' : zone === 'Europe/London' ? 'London' : zone)]
    if (t.sun_elevation_deg != null) parts.push('sun ' + Math.round(t.sun_elevation_deg) + '°')
    if (t.local_solar_hour != null) parts.push('Titan hour ' + t.local_solar_hour.toFixed(1))
    if (t.look) parts.push(t.look)
    return parts.join(' · ')
  }
  // set_time, one call at a time: while one runs, the last value waits.
  let busy = false,
    queued = null
  async function setInstant(ms, label) {
    if (!Number.isFinite(ms)) return
    instant = ms
    if (busy) {
      queued = [ms, label]
      return
    }
    busy = true
    try {
      const args = { time: isoUtc(ms) }
      if (isTitan()) args.time_system = 'titan-utc'
      const r = await call('set_time', args)
      if (view) view.time = { ...(view.time ?? {}), ...r, instant: r.instant }
      readout.value = readoutText(r)
      for (const b of looks.children) pressed(b, b.textContent.toLowerCase() === r.look)
      if (label) say(label + ': ' + readoutText(r))
    } catch (e) {
      say(message(e), true)
    } finally {
      busy = false
      if (queued) {
        const [m, l] = queued
        queued = null
        setInstant(m, l)
      } else if (label) drawTime()
    }
  }
  async function setLook(n, mark = true) {
    if (mark) checkpoint()
    try {
      const r = await call('set_time', { time: n })
      if (view) view.time = { ...r }
      for (const b of looks.children) pressed(b, b.textContent.toLowerCase() === n)
      readout.value = readoutText(r)
      say('Lighting: ' + n)
    } catch (e) {
      say(message(e), true)
    }
  }
  function fromInputs() {
    const { zone } = zoneOf()
    if (!date.value) return NaN
    const [h, m] = (clock.value || '00:00').split(':').map(Number)
    return dayStart(date.value, zone) + (h * 60 + m) * 60000
  }
  date.onchange = () => {
    checkpoint()
    setInstant(fromInputs(), 'Date')
  }
  clock.onchange = () => {
    checkpoint()
    setInstant(fromInputs(), 'Time')
  }
  scrub.oninput = () => {
    begin()
    const { zone } = zoneOf()
    const start = dayStart(date.value || wallParts(instant, zone).date, isTitan() ? 'UTC' : zone)
    const ms = isTitan() ? start + (Number(scrub.value) / 1000) * TITAN_DAY_MS : start + Number(scrub.value) * 60000
    clock.value = wallParts(ms, zone).time
    setInstant(ms)
  }
  scrub.onchange = () => {
    editing = false
    drawTime()
  }
  zonePlace.onclick = () => {
    zoneMode = 'place'
    drawTime()
  }
  zoneUtc.onclick = () => {
    zoneMode = 'utc'
    drawTime()
  }

  // ---- place
  function drawPlace() {
    const p = placeOf()
    const geo = !!geoOf(id) || isTitan()
    latlon.hidden = !view || (!p && view?.target?.x == null)
    latRow.hidden = lonRow.hidden = !geo
    for (const a of angles) a.hidden = isTitan()
    if (p) {
      lat.value = String(p.lat)
      lon.value = String(p.lon)
    }
    const c = view?.camera
    const one = (v) => String(Math.round(v * 10) / 10)
    if (c?.heading_deg != null) heading.value = one(((c.heading_deg % 360) + 360) % 360)
    if (c?.pitch_deg != null) pitch.value = one(c.pitch_deg)
    // A drag on latitude or longitude moves about four eye heights across the field's travel.
    const hNow = currentHeight(heightRange(id, geoOf(id)))
    latDrag.span = lonDrag.span = Math.min(90, Math.max(0.0005, ((Number.isFinite(hNow) ? hNow : 1000) * 4) / 111000))
    views.replaceChildren(
      ...(view?.viewpoints ?? []).map((label) => {
        const b = el('button', { type: 'button', 'aria-pressed': view?.viewpoint === label ? 'true' : 'false', text: label })
        b.onclick = () => run(() => goTo({ view: label }), label)
        return b
      }),
    )
    const r = heightRange(id, geoOf(id))
    heightRow.hidden = !view || (!view.camera && !isTitan())
    const h = currentHeight(r)
    if (Number.isFinite(h)) {
      height.value = String(heightToSlider(h, r.min, r.max))
      heightValue.value = formatHeight(h)
      height.setAttribute('aria-valuetext', formatHeight(h))
    }
  }
  function currentHeight(r) {
    if (!view) return NaN
    if (isTitan()) return view.eye?.height_m
    if (r.key === 'alt_m') {
      if (view.globe?.altitude_m != null) return view.globe.altitude_m
      if (view.eye?.height_m != null && view.target?.height_m != null) return Math.max(r.min, view.eye.height_m - view.target.height_m)
    }
    return view.camera?.range
  }
  // go_to's arguments for the camera now, with some values changed (o: lat, lon, h, heading, pitch).
  // While a drag runs, `view` stays the view at its start.
  function cameraArgs(o = {}) {
    const r = heightRange(id, geoOf(id))
    const p = placeOf()
    const h = o.h ?? currentHeight(r)
    const la = o.lat ?? p?.lat,
      lo = o.lon ?? p?.lon
    if (isTitan()) return la != null ? { lon: lo, lat: la, ...(Number.isFinite(h) ? { alt_m: Math.max(1, h) } : {}) } : null
    const args = {}
    if (la != null && lo != null) {
      Object.assign(args, { lon: lo, lat: la })
      if (view?.target?.height_m != null) args.height_m = Math.max(-50, Math.min(2000, view.target.height_m))
    } else if (view?.target?.x != null) args.point = [view.target.x, view.target.y, view.target.z]
    else return null
    if (Number.isFinite(h)) args[r.key] = h
    const hd = o.heading ?? view?.camera?.heading_deg
    if (hd != null) args.heading_deg = ((hd % 360) + 360) % 360
    const pt = o.pitch ?? view?.camera?.pitch_deg
    if (pt != null) args.pitch_deg = o.pitch != null ? Math.max(5, Math.min(89, pt)) : pitchForHeight(pt, h, r.key)
    return args
  }
  // Live preview: one jump a frame while a slider or a number is dragged (no glide).
  let frame = 0,
    editing = false
  function begin() {
    if (!editing) checkpoint()
    editing = true
  }
  function preview(o, note) {
    begin()
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const args = cameraArgs(o)
      if (!args) return
      goTo({ ...args, animate: false }).then(
        () => note && say(note),
        (e) => say(message(e), true),
      )
    })
  }
  async function commit(o, label, glide = false) {
    begin()
    editing = false
    cancelAnimationFrame(frame)
    const args = cameraArgs(o)
    if (!args) return
    await run(() => goTo(glide ? args : { ...args, animate: false }), label, false)
  }
  height.oninput = () => {
    const r = heightRange(id, geoOf(id))
    const h = sliderToHeight(Number(height.value), r.min, r.max)
    heightValue.value = formatHeight(h)
    height.setAttribute('aria-valuetext', formatHeight(h))
    preview({ h }, 'Height ' + formatHeight(h))
  }
  height.onchange = () => {
    const r = heightRange(id, geoOf(id))
    commit({ h: sliderToHeight(Number(height.value), r.min, r.max) }, 'Height ' + heightValue.value)
  }
  // The number fields: drag (scalar-scrub.js) previews and commits; typing commits with a glide.
  const latDrag = { span: 0.05, preview: (v) => preview({ lat: v }), commit: (v) => commit({ lat: v }, 'Latitude ' + v), cancel: () => restoreEdit() }
  const lonDrag = { span: 0.05, preview: (v) => preview({ lon: v }), commit: (v) => commit({ lon: v }, 'Longitude ' + v), cancel: () => restoreEdit() }
  scrubNumber(lat, latDrag)
  scrubNumber(lon, lonDrag)
  scrubNumber(heading, { span: 360, preview: (v) => preview({ heading: v }), commit: (v) => commit({ heading: v }, 'Heading ' + v + '°'), cancel: () => restoreEdit() })
  scrubNumber(pitch, { preview: (v) => preview({ pitch: v }), commit: (v) => commit({ pitch: v }, 'Pitch ' + v + '°'), cancel: () => restoreEdit() })
  for (const [input, key, name] of [[lat, 'lat', 'Latitude'], [lon, 'lon', 'Longitude'], [heading, 'heading', 'Heading'], [pitch, 'pitch', 'Pitch']])
    input.addEventListener('change', () => {
      const v = input.valueAsNumber
      if (!Number.isFinite(v)) return drawPlace()
      commit({ [key]: v }, name + ' ' + v, true)
    })
  // A drag given up (Escape): back to the view at its start.
  function restoreEdit() {
    cancelAnimationFrame(frame)
    if (!editing) return
    editing = false
    const s = undo.pop()
    drawUndo()
    if (s) restore(s)
  }

  // ---- undo and redo: the time and place before each change (the share state, shareFromView)
  const undo = [],
    redo = []
  const snapshot = () => (view ? shareFromView(view, id) : null)
  function drawUndo() {
    undoBtn.disabled = !undo.length
    redoBtn.disabled = !redo.length
  }
  function checkpoint() {
    const s = snapshot()
    if (!s) return
    const last = undo.at(-1)
    if (last && JSON.stringify(last) === JSON.stringify(s)) return
    undo.push(s)
    if (undo.length > 40) undo.shift()
    redo.length = 0
    drawUndo()
  }
  async function restore(s) {
    if (s.world !== worldId()) return
    const r = readShare(shareHash(s))
    try {
      if (r.go) await goTo({ ...r.go, animate: false })
      if (s.time) await call('set_time', { time: s.time, ...(isTitan() && !LIGHTING.includes(s.time) ? { time_system: 'titan-utc' } : {}) })
    } catch (e) {
      say(message(e), true)
    }
    await refresh()
  }
  async function step(from, to, label) {
    if (!from.length) return
    const cur = snapshot()
    const s = from.pop()
    if (cur) to.push(cur)
    drawUndo()
    await restore(s)
    say(label)
  }
  undoBtn.onclick = () => step(undo, redo, 'Undone')
  redoBtn.onclick = () => step(redo, undo, 'Redone')

  let searchTimer = 0,
    searchSeq = 0
  search.oninput = () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(findPlaces, 220)
  }
  search.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      clearTimeout(searchTimer)
      findPlaces().then(() => results.querySelector('button')?.click())
    }
  }
  async function findPlaces() {
    const q = search.value.trim()
    const seq = ++searchSeq
    if (q.length < 2) {
      results.replaceChildren()
      return
    }
    const found = []
    try {
      const r = await call('find_places', { query: q, limit: 12 })
      found.push(...(r.places ?? []))
    } catch (e) {
      say(message(e), true)
    }
    if (isTitan()) {
      try {
        const r = await call('titan_find_places', { query: q })
        for (const p of r.places ?? r.results ?? (Array.isArray(r) ? r : []))
          found.push({ name: p.name ?? p.label ?? p.id, kind: p.kind ?? 'place', titan: p.id ?? p.name })
      } catch {}
    }
    if (seq !== searchSeq) return
    results.replaceChildren(
      ...found.slice(0, 16).map((p) => {
        const b = el('button', { type: 'button' }, el('span', { text: p.name }), el('small', { text: p.kind ?? '' }))
        b.onclick = () => {
          // Drift City takes its views and addresses as places (titan go_to).
          const args =
            p.kind === 'world'
              ? { world: p.world }
              : p.titan || isTitan()
                ? { place: p.titan ?? p.view ?? p.name }
                : p.kind === 'viewpoint'
                  ? { view: p.view }
                  : { place: p.name }
          run(() => goTo(args), p.name)
        }
        return el('li', {}, b)
      }),
    )
    if (!found.length) results.replaceChildren(el('li', { class: 'tp-empty', text: 'Nothing found here for “' + q + '”.' }))
  }

  // ---- shots
  function drawShots() {
    const list = shotsOf(id)
    shots.hidden = !list.length
    shots.replaceChildren(
      ...list.map((s) => {
        const b = el('button', { type: 'button', text: s.label, 'data-shot': s.id })
        b.onclick = () => runShot(s)
        return b
      }),
    )
  }
  async function runShot(s) {
    checkpoint()
    say(s.label + '…')
    try {
      const args = { ...s.go }
      if (s.place_of === 'view') {
        await readView()
        const p = placeOf()
        if (!p) throw Error('The view has no position on the body yet.')
        Object.assign(args, p)
      }
      await goTo(args)
      // The sun and the look are of the place looked at: set the time once the glide has ended.
      await settle()
      if (s.time) {
        await readView()
        if (typeof s.time === 'string') {
          if (LIGHTING.includes(s.time)) await setLook(s.time, false)
          else await setInstant(Date.parse(s.time), s.label)
        } else if (s.time.event) {
          // The event of the place of the shot (its go_to lon and lat), on the date shown.
          const p = s.go.lon != null ? { lon: s.go.lon, lat: s.go.lat } : placeOf()
          const z = placeZone(p.lon, p.lat).zone
          const ev = sunEvents(wallParts(instant, z).date, z, p.lon, p.lat)
          await setInstant(ev[s.time.event], s.label)
        }
      }
      await refresh()
      say(s.label)
    } catch (e) {
      say(message(e), true)
    }
  }

  // ---- share
  function link() {
    const s = shareFromView(view, id)
    // Keep the world's free view in the link so that the camera can be placed on load.
    // The worlds match a view label in lower case (worlds/index.js).
    if (view?.viewpoint && !view?.follows) s.view = view.viewpoint.toLowerCase()
    else if (FREE_VIEW[id]?.view && (s.lon != null || s.point)) s.view = FREE_VIEW[id].view
    const search = new URLSearchParams(location.search)
    search.delete('offscreen')
    const qs = search.toString()
    return location.origin + location.pathname + (qs ? '?' + qs.replace(/=(&|$)/g, '$1') : '') + shareHash(s, location.hash)
  }
  function drawShare() {
    url.value = view ? link() : location.href
    shareBtn.hidden = !navigator.share
  }
  shareBtn.onclick = async () => {
    try {
      await navigator.share({ title: 'Lucid Goose', url: url.value })
    } catch {}
  }
  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url.value)
      say('Link copied.')
    } catch {
      url.select()
      say('Select the link and copy it.')
    }
  }
  url.onfocus = () => url.select()
  saveBtn.onclick = () => {
    saveView()
    say('Saving the view with its credits.')
  }
  toolsBtn.onclick = () => openTools(toolsBtn)

  // ---- tabs, open and close
  function select(name, focus = false) {
    tab = name
    for (const t of tabs) {
      const on = t.id === 'tp-tab-' + name
      t.setAttribute('aria-selected', on ? 'true' : 'false')
      t.tabIndex = on ? 0 : -1
      if (on && focus) t.focus()
    }
    timePanel.hidden = name !== 'time'
    placePanel.hidden = name !== 'place'
    sharePanel.hidden = name !== 'share'
    if (name === 'share') drawShare()
  }
  tabs.forEach((t, i) => {
    t.onclick = () => select(t.textContent.toLowerCase())
    t.onkeydown = (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (d) select(tabs[(i + d + tabs.length) % tabs.length].textContent.toLowerCase(), true)
      if (e.key === 'Home') select('time', true)
      if (e.key === 'End') select('share', true)
    }
  })
  async function refresh() {
    await readView()
    drawShots()
    drawTime()
    drawPlace()
    if (tab === 'share') drawShare()
  }
  async function open(from = opener) {
    returnTo = from
    if (!dialog.open) dialog.show()
    opener.setAttribute('aria-expanded', 'true')
    document.body.classList.add('tp-open')
    select(tab)
    tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.focus()
    await refresh()
  }
  function hide() {
    if (!dialog.open) return
    dialog.close()
  }
  dialog.addEventListener('close', () => {
    opener.setAttribute('aria-expanded', 'false')
    document.body.classList.remove('tp-open')
    returnTo?.focus?.()
  })
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      hide()
    }
  })
  close.onclick = hide

  // Click opens; a long press (600 ms) opens the Tools panel.
  let pressTimer = 0,
    long = false
  let downAt = 0
  opener.addEventListener('pointerdown', () => {
    long = false
    downAt = performance.now()
    clearTimeout(pressTimer)
    pressTimer = setTimeout(() => {
      long = true
      openTools(opener)
    }, 600)
  })
  // Not on pointercancel: a touch browser cancels the pointer when it starts its own long-press gesture.
  opener.addEventListener('pointerup', () => {
    clearTimeout(pressTimer)
    // A busy main thread can hold the timer back: the length of the press decides.
    if (!long && downAt && performance.now() - downAt >= 600) {
      long = true
      openTools(opener)
    }
    downAt = 0
  })
  opener.addEventListener('pointerleave', () => {
    clearTimeout(pressTimer)
    downAt = 0
  })
  // Android Chrome's long press is a contextmenu event: the same action.
  opener.addEventListener('contextmenu', (e) => {
    e.preventDefault()
    if (long) return
    clearTimeout(pressTimer)
    long = true
    openTools(opener)
  })
  opener.onclick = () => {
    if (long) {
      long = false
      return
    }
    if (dialog.open) hide()
    else open()
  }

  async function run(fn, label, mark = true) {
    if (mark) checkpoint()
    say(label + '…')
    try {
      await fn()
      await settle()
      say(label)
      await refresh()
    } catch (e) {
      say(message(e), true)
    }
  }

  // ---- the share hash on load: once per route, after the world has loaded
  let applied = null
  async function worldLoaded() {
    const hash = location.hash
    // Undo stays within one world.
    if (undo.at(-1)?.world !== worldId()) {
      undo.length = redo.length = 0
      drawUndo()
    }
    if (applied !== hash) {
      applied = hash
      const s = readShare(hash)
      const wid = worldId()
      try {
        // Drift City reads its own time and place from the route (titan-city.js titanCityOptions).
        if (s.place && wid !== 'titancity' && !s.go) await goTo({ place: s.place, animate: false })
        if (s.go) await goTo({ ...s.go, animate: false })
        if (s.time && wid !== 'titancity') {
          await call('set_time', { time: s.time })
        }
      } catch (e) {
        say(message(e), true)
        if (!dialog.open) console.warn('Time and place from the link:', message(e))
      }
    }
    if (dialog.open) refresh()
  }
  return { open, close: hide, refresh, worldLoaded, dialog, opener }
}
