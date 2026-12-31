// The Anatomy panel: a touch-first sheet (the node editor's and the Compositor sheet's look) for any character
// that has anatomy (world.anatomy, characters/anatomy-xray.js registerAnatomy; a placed scene's own too). The
// skin solid, ghost or off and the inner layers (bones, sinew, fat, muscles, joints) are the compositor's layers
// part nodes of the person 'character' (P.character.<layer>:c<per cent>, comp= in the link); the panel is state in the link (panel=anatomy, with
// follow=<character>). Over the view: an overlay of lines for vectors (each muscle's line of action and an arrow
// from insertion toward origin, sized by force; each joint's limit sector, rest and current angle). A readout for
// the tapped part; pause, one step and slow motion for this character only; the WebMCP tool get_anatomy.
// Design: docs/anatomy-panel-20261215.md.
import { Bone, Layers3, Link, Network, Pause, Play, SlidersHorizontal, StepForward, X } from 'lucide'
import { Vector3 } from 'three'
import { ANATOMY_LAYERS, LAYER_OF, SKIN_MODES, anatomySummary, formatLayers, heat, jointDirection, layerName, layersOfState, pageAnatomy, parseLayers, partsOf } from './engine/characters/anatomy-view.js'
import { setXray } from './engine/compositor.js'
import { PLAIN_LOOK } from './engine/characters/anatomy-xray.js'
import { readShare } from './time-place.js'
import { registerTools } from './webmcp.js'
import { BROWSER_AGENT, PERSON } from './engine/cameras.js'
import { pointOf } from './entities.js'
import { checkArgs } from './engine/webmcp-world.js'
import { button, div, el, icon } from './node-ui-controls.js'
import './anatomy-panel.css'

const SWATCH = { bones: '#d8cfb4', sinew: '#f3d64a', fat: '#efc65a', muscles: 'linear-gradient(90deg,#3d7fff,#e0478f,#ffb02e)', joints: '#3fd3e6' }
// the part list's groups, in order; a group takes the character's name of its layer (a jellyfish's 'Ring muscle')
const KIND_GROUP = ['muscle', 'tendon', 'fat', 'volume', 'joint', 'bone']
const WHO_HAS = 'Ana, Crumble, Parkie, the people near the eye (#moglob, #london) and the jellyfish in Greenland Dock have it.'
// the look the panel offers when it opens from a card on a plain look
const OPENING_LOOK = { skin: 'ghost', anatomy: 'bmj' }
const toSrgb = (c) => {
  const f = (x) => Math.round(255 * Math.min(1, Math.max(0, x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)))
  return 'rgb(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ')'
}
/** A number with an SI prefix: 9.2e7 N -> "92 MN". */
export function si(x, unit) {
  if (x == null || !Number.isFinite(x)) return '–'
  const a = Math.abs(x)
  const [k, p] = a >= 1e9 ? [1e9, 'G'] : a >= 1e6 ? [1e6, 'M'] : a >= 1e3 ? [1e3, 'k'] : [1, '']
  const v = x / k
  return (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' ' + p + unit
}
const degOf = (r) => ((r * 180) / Math.PI).toFixed(1) + '°'

/**
 * Mount the panel. player: the Player; compositor: the compositor view (graph(), set()); tools: () => the world
 * tools (go_to follow, get_view share link); entities: the registry of the characters (entities.js).
 */
export function anatomyPanel(player, { compositor, entities, tools = () => null } = {}) {
  // ---------- elements
  const sheet = el('aside', 'anat-sheet')
  sheet.id = 'anat-panel'
  sheet.hidden = true
  sheet.setAttribute('aria-label', 'Anatomy')
  const brand = div('ne-brand')
  const title = el('strong', '', 'Anatomy')
  brand.append(icon(Bone), title)
  const who = el('select', 'anat-who')
  who.setAttribute('aria-label', 'Character')
  who.onchange = () => choose(who.value)
  const playBtn = button('Pause this character', Pause, () => togglePause())
  const stepBtn = button('One step (1/60 s)', StepForward, () => current()?.clock.stepOnce())
  const rate = el('select', 'anat-rate')
  rate.setAttribute('aria-label', 'Speed of this character')
  for (const [v, t] of [[1, '1×'], [0.5, '½×'], [0.25, '¼×'], [0.1, '⅒×']]) rate.append(Object.assign(el('option', '', t), { value: String(v) }))
  rate.onchange = () => {
    const p = current()
    if (p) p.clock.rate = Number(rate.value)
  }
  const head = div('ne-header anat-head')
  head.append(brand, who, playBtn, stepBtn, rate, button('Copy the link to this view', Link, copyLink), button('Close', X, () => close()))

  const skinRow = div('anat-row')
  skinRow.setAttribute('role', 'group')
  skinRow.setAttribute('aria-label', 'Skin')
  skinRow.append(el('span', 'anat-label', 'Skin'))
  const skinButtons = SKIN_MODES.map((mode) => {
    const b = el('button', 'anat-chip', mode === 'ghost' ? 'X-ray' : mode[0].toUpperCase() + mode.slice(1))
    b.type = 'button'
    b.title = { solid: 'The skin as it is', ghost: 'The skin as a ghost: see through it to the inner layers', off: 'No skin' }[mode]
    b.onclick = () => setLook({ skin: mode })
    skinRow.append(b)
    return [mode, b]
  })
  const explode = el("button", "anat-chip", "Explode")
  explode.type = "button"
  explode.title = "Separate Ana’s anatomical layers in the neutral pose"
  explode.onclick = () => {
    const dialog = document.createElement("dialog")
    dialog.setAttribute("aria-label", "Ana in layers")
    dialog.style.cssText = "padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#08141c"
    const atlas = document.createElement("iframe")
    atlas.title = "Ana in layers"
    atlas.src = "./atlas/index.html"
    atlas.style.cssText = "display:block;width:100%;height:100%;border:0"
    const receive = event => {
      if (event.source === atlas.contentWindow && event.data === "close-ana-atlas") dialog.close()
    }
    window.addEventListener("message", receive)
    dialog.onclose = () => {
      window.removeEventListener("message", receive)
      dialog.remove()
    }
    document.body.append(dialog)
    dialog.append(atlas)
    dialog.showModal()
  }
  const layerRow = div('anat-row')
  layerRow.setAttribute('role', 'group')
  layerRow.setAttribute('aria-label', 'Inner layers')
  const layerButtons = ANATOMY_LAYERS.map((l) => {
    const b = el('button', 'anat-chip')
    b.type = 'button'
    const sw = el('i', 'anat-swatch')
    sw.style.background = SWATCH[l]
    b.append(sw, el('span', '', layerName(null, l)))
    b.onclick = () => {
      const now = parseLayers(lookNow().anatomy)
      const next = now.includes(l) ? now.filter((x) => x !== l) : [...now, l]
      setLook({ anatomy: formatLayers(next) })
    }
    layerRow.append(b)
    return [l, b]
  })
  const legend = div('anat-legend')
  legend.innerHTML =
    '<span>Activation 0</span><i class="anat-ramp"></i><span>1</span>' +
    '<span class="anat-note">Arrows pull insertion toward origin, size by force. Brighter sinew: more tension. Redder fat: more lag.</span>'
  const note = el('p', 'anat-note')
  note.hidden = true
  // the same three ways on for every character: its layers, its tree as nodes, its tree as values
  const waysRow = div('anat-row')
  waysRow.setAttribute('role', 'group')
  waysRow.setAttribute('aria-label', 'Edit')
  const ways = [
    ['layers', 'Layers', Layers3, 'All layers of this person'],
    ['nodes', 'Nodes', Network, 'The shapes of this character as a tree of nodes'],
    ['values', 'Values', SlidersHorizontal, 'The numbers and colours of this character'],
  ].map(([way, text, glyph, about]) => {
    const b = el('button', 'anat-chip')
    b.type = 'button'
    b.title = about
    b.append(icon(glyph), el('span', '', text))
    b.onclick = async () => {
      const e = item()
      if (!e) return
      try {
        if (way !== 'nodes') close()
        await entities.select(e.id, { open: way })
      } catch (err) {
        say(String(err?.message || err), true)
      }
    }
    waysRow.append(b)
    return [way, b]
  })
  const part = el('select', 'anat-part')
  part.setAttribute('aria-label', 'Part')
  part.onchange = () => select(part.value || null)
  const readout = el('dl', 'anat-readout')
  const status = el('p', 'anat-status')
  status.setAttribute('role', 'status')
  status.setAttribute('aria-live', 'polite')
  const body = div('anat-body')
  body.append(waysRow, explode, skinRow, layerRow, legend, note, part, readout)
  sheet.append(head, body, status)
  document.body.append(sheet)

  const overlay = el('canvas', 'anat-overlay')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.hidden = true
  document.body.append(overlay)
  const ctx = overlay.getContext('2d')

  // ---------- state
  let open = false,
    targetId = null,
    selected = null,
    lastReadout = 0,
    lastParts = ''
  const layerCache = new Map()
  const stats = { frames: 0, ms: 0, overlayMs: 0 }

  const providers = entities.providers
  /** The characters that this sheet can show: with anatomy, or with a tree only (then without inner layers). */
  const shown = () => entities.list().filter(entities.opens)
  /** The provider of the shown character; null: it has no anatomy, or there is none here. */
  function current() {
    const ps = providers()
    if (targetId) {
      const e = entities.find(targetId)
      if (e && entities.opens(e)) return e.provider
    }
    if (!ps.size) return null
    const follow = readShare(location.hash).follow
    if (follow && ps.has(follow.toLowerCase())) return ps.get(follow.toLowerCase())
    return ps.values().next().value
  }
  /** The shown character as an entity. */
  function item() {
    const all = shown(), p = current()
    if (p) return all.find((e) => e.provider === p) ?? null
    return all.find((e) => targetId && e.id.toLowerCase() === targetId.toLowerCase()) ?? all.find((e) => e.id === entities.selected()?.id) ?? all[0] ?? null
  }
  function lookNow() {
    return player.world?.anatomyLook ?? { skin: 'solid', anatomy: '' }
  }
  const layersOf = (text) => {
    let v = layerCache.get(text)
    if (!v) layerCache.set(text, (v = parseLayers(text)))
    return v
  }

  // ---------- the look lives in the compositor's part nodes
  function setLook(change) {
    try {
      compositor.set({ graph: setXray(compositor.graph(), change) })
      say('')
    } catch (e) {
      say(String(e?.message || e), true)
    }
    sync()
  }

  // ---------- the link: panel=anatomy (and follow=<character> when the panel names one)
  function writeHash(on, id) {
    const h = location.hash
    if (!h || h === '#') return
    const [route, query = ''] = h.slice(1).split('?')
    const q = new URLSearchParams(query)
    if (on) q.set('panel', 'anatomy')
    else if (q.get('panel') === 'anatomy') q.delete('panel')
    if (on && id) q.set('follow', id)
    const enc = (v) => encodeURIComponent(v).replace(/%3A/gi, ':').replace(/%2F/gi, '/').replace(/%2C/gi, ',').replace(/%40/gi, '@').replace(/%7E/gi, '~')
    const text = [...q].map(([k, v]) => (v === '' ? enc(k) : enc(k) + '=' + enc(v))).join('&')
    const next = '#' + route + (text ? '?' + text : '')
    if (next !== h) history.replaceState(history.state, '', location.pathname + location.search + next)
  }
  async function copyLink() {
    let url = location.href
    try {
      url = (await tools()?.call('get_view'))?.share_url ?? url
    } catch {}
    try {
      await navigator.clipboard.writeText(url)
      say('Link copied: ' + url)
    } catch {
      say(url)
    }
  }

  // ---------- open, close, choose
  /** Open on a character (id), or on the followed one, or the world's first. look: set the opening look. */
  function openPanel(id = null, { look = false, follow = false } = {}) {
    const asked = id && entities.find(id)
    if (asked) targetId = asked.id
    open = true
    sheet.hidden = false
    overlay.hidden = false
    const p = current()
    writeHash(true, follow && p ? p.id : null)
    if (follow && p)
      Promise.resolve()
        .then(() => tools()?.call('go_to', { follow: p.id }))
        .catch(() => {})
    const l = lookNow()
    if (look && p?.overlay) player.world.viewLayers?.('whole')
    if (look && p && l.skin === 'solid' && !l.anatomy) setLook(p?.overlay ? { anatomy: OPENING_LOOK.anatomy } : OPENING_LOOK)
    sync()
    if (!item()) say('No character with anatomy or a tree here. ' + WHO_HAS)
    else say('')
  }
  function close() {
    open = false
    sheet.hidden = true
    overlay.hidden = true
    for (const p of providers().values()) {
      p.watch(false)
      p.clock.paused = false
      p.clock.rate = 1
    }
    writeHash(false)
  }
  function choose(id) {
    targetId = id
    selected = null
    sync()
  }
  function togglePause() {
    const p = current()
    if (!p) return
    p.clock.paused = !p.clock.paused
    sync()
  }
  function select(id) {
    selected = id
    lastReadout = 0
  }
  function say(text, bad = false) {
    status.textContent = text
    status.classList.toggle('bad', bad)
  }

  // ---------- the controls reflect the state
  function sync() {
    const all = shown()
    const p = current(),
      e = item()
    const ids = all.map((x) => x.id).join()
    if (who.dataset.ids !== ids) {
      who.replaceChildren(...all.map((x) => new Option(x.name, x.id)))
      who.dataset.ids = ids
    }
    who.hidden = all.length < 2
    explode.hidden = p?.id?.toLowerCase() !== "ana"
    if (e) who.value = e.id
    title.textContent = 'Anatomy' + (e ? ' · ' + e.name : '')
    for (const [way, b] of ways) b.hidden = way === 'layers' ? !e?.own?.figure : !e?.tree
    layerRow.hidden = part.hidden = readout.hidden = legend.hidden = !p
    const l = lookNow()
    for (const [mode, b] of skinButtons) b.setAttribute('aria-pressed', String(l.skin === mode))
    const on = layersOf(l.anatomy ?? '')
    // the character's own layers and their names (a jellyfish: chains, mesoglea, ring muscle, sockets)
    const state = p?.state ?? null
    const has = state ? layersOfState(state) : ANATOMY_LAYERS
    // lines over the picture only: no skin mode here, and the character's own words about its muscles
    skinRow.hidden = !p || !!p.overlay
    legend.lastElementChild.hidden = !!p?.overlay
    note.hidden = p ? !p.overlay || !state?.note : !e
    if (!p && e) note.textContent = 'No bones or muscles are made for ' + e.name + '. Nodes and Values open the shapes.'
    else if (!note.hidden && note.textContent !== state.note) note.textContent = state.note
    for (const [layer, b] of layerButtons) {
      b.setAttribute('aria-pressed', String(on.includes(layer)))
      b.hidden = !has.includes(layer)
      const name = layerName(state, layer)
      if (b.lastElementChild.textContent !== name) b.lastElementChild.textContent = name
    }
    const paused = !!p?.clock.paused
    playBtn.replaceChildren(icon(paused ? Play : Pause))
    playBtn.title = paused ? 'Play this character' : 'Pause this character'
    playBtn.setAttribute('aria-label', playBtn.title)
    playBtn.setAttribute('aria-pressed', String(paused))
    stepBtn.disabled = !paused
    if (p) rate.value = String(p.clock.rate)
    // a person of the crowd runs on the crowd's clock: no pause, step or rate of its own
    const fixed = !!p?.clock.fixed
    playBtn.disabled = rate.disabled = fixed || !p
    if (fixed) {
      stepBtn.disabled = true
      playBtn.title = 'Runs on the crowd’s clock'
      playBtn.setAttribute('aria-label', playBtn.title)
    }
  }
  function fillParts(state) {
    const key = state.character + ':' + partsOf(state).length
    if (key === lastParts) return
    lastParts = key
    const none = new Option('Tap a part in the view, or choose one', '')
    const groups = KIND_GROUP.map((kind) => {
      const g = el('optgroup')
      g.label = kind === 'volume' ? 'Volumes' : layerName(state, LAYER_OF[kind])
      for (const x of partsOf(state).filter((y) => y.kind === kind)) g.append(new Option(x.name, x.id))
      return g
    }).filter((g) => g.children.length)
    part.replaceChildren(none, ...groups)
    part.value = selected ?? ''
  }
  function row(k, v) {
    return [el('dt', '', k), el('dd', '', v)]
  }
  function showReadout(state) {
    const x = selected && partsOf(state).find((y) => y.id === selected)
    if (!x) {
      readout.replaceChildren(...row('Part', 'none chosen'))
      return
    }
    const rows = [row('Name', x.name), row('Kind', x.kind)]
    if (x.density) rows.push(row('Density', x.density + ' kg/m³'))
    if (x.kind === 'muscle') {
      const bar = el('i', 'anat-bar')
      bar.style.setProperty('--v', String(x.activation))
      bar.style.setProperty('--c', toSrgb(heat(x.activation)))
      const dd = el('dd', '', x.activation.toFixed(2) + ' ')
      dd.append(bar)
      rows.push([el('dt', '', 'Activation'), dd])
      rows.push(row('Force', x.force == null ? 'not given by this solver' : si(x.force, 'N') + ' (' + Math.round(100 * x.force_share) + ' % of peak)'))
      if (x.length != null) rows.push(row('Length / rest', x.length.toFixed(2) + ' / ' + x.rest_length.toFixed(2) + ' m (' + x.length_ratio.toFixed(3) + ')'))
      if (x.sites && x.attachments) {
        rows.push(row('Length change', ((x.length - x.rest_length) * 1000).toFixed(1) + ' mm'))
        rows.push(row('Speed', x.speed.toFixed(3) + ' m/s'))
        rows.push(row('Attachments', x.attachments.map(a => a.id).join(' → ')))
      }
      if (x.fibre_ratio != null) rows.push(row('Fibre / optimal', x.fibre_ratio.toFixed(3)))
      rows.push(row(x.drive === 'actuator' ? 'Drives' : 'Joint', x.joint))
      if (x.drawn) rows.push(row('Contraction', 'insertion toward origin'))
      else rows.push(row('Drawn', x.why ?? 'no (a deep muscle)'))
    } else if (x.kind === 'tendon') {
      rows.push(row('Tension', si(x.tension, 'N') + ' (' + Math.round(100 * x.tension_share) + ' %)'))
      rows.push(row('Length / rest', x.length.toFixed(2) + ' / ' + x.rest_length.toFixed(2) + ' m'))
    } else if (x.kind === 'fat') {
      // a pad's lag from its home; a tissue sector's (the jellyfish's mesoglea) bend from its rest shape
      const what = x.displacement || x.lag == null ? 'Lag from rest' : 'Bend from rest shape'
      rows.push(row(what, x.lag == null ? 'not read (solved on the GPU)' : x.lag.toFixed(3) + ' m'))
      rows.push(row('Mass', x.mass < .1 ? (1000*x.mass).toFixed(1) + ' g' : x.mass >= 1000 ? (x.mass / 1000).toFixed(1) + ' t' : x.mass.toFixed(1) + ' kg'))
    } else if (x.kind === 'volume') {
      rows.push(row('Volume / rest', x.volume.toFixed(3) + ' / ' + x.rest_volume.toFixed(3) + ' m³ (' + x.ratio.toFixed(3) + ')'))
      if (x.compliance != null) rows.push(row('Compliance', x.compliance.toExponential(1) + ' m³/N'))
    } else if (x.kind === 'joint') {
      rows.push(row('Socket', x.socket))
      rows.push(row('Angle', degOf(x.angle) + ' (rest ' + degOf(x.rest) + ')'))
      rows.push(row('Limits', degOf(x.lo) + ' to ' + degOf(x.hi)))
      if (x.rate != null) rows.push(row('Rate', degOf(x.rate) + '/s'))
      if (x.torque != null) rows.push(row('Torque', si(x.torque, 'N·m')))
    } else if (x.kind === 'bone') {
      if (x.length) rows.push(row('Length', x.length < .1 && !x.rest_length ? (1000*x.length).toFixed(1) + ' mm' : x.length.toFixed(2) + (x.rest_length ? ' / ' + x.rest_length.toFixed(2) + ' m rest' : ' m')))
      rows.push(row('Mass', x.mass < .1 ? (1000*x.mass).toFixed(1) + ' g' : x.mass >= 1000 ? (x.mass / 1000).toFixed(1) + ' t' : x.mass.toFixed(1) + ' kg'))
    }
    readout.replaceChildren(...rows.flat())
  }

  // ---------- overlay: lines for the vectors, in CSS pixels over the view
  const v = new Vector3()
  function toScreen(p, object, camera, rect, out) {
    v.set(p[0], p[1], p[2]).applyMatrix4(object.matrixWorld).project(camera)
    if (v.z < -1 || v.z > 1) return null
    out[0] = rect.left + ((v.x + 1) / 2) * rect.width
    out[1] = rect.top + ((1 - v.y) / 2) * rect.height
    return out
  }
  const A = [0, 0],
    B = [0, 0],
    C = [0, 0]
  function arrow(x0, y0, x1, y1, size, colour) {
    const dx = x1 - x0,
      dy = y1 - y0
    const l = Math.hypot(dx, dy)
    if (l < 2) return
    const ux = dx / l,
      uy = dy / l
    ctx.strokeStyle = colour
    ctx.fillStyle = colour
    ctx.lineWidth = Math.max(1.5, size * 0.35)
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1 - ux * size, y1 - uy * size)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x1 - ux * size - uy * size * 0.55, y1 - uy * size + ux * size * 0.55)
    ctx.lineTo(x1 - ux * size + uy * size * 0.55, y1 - uy * size - ux * size * 0.55)
    ctx.closePath()
    ctx.fill()
  }
  function drawOverlay(p, state, layers) {
    const t0 = performance.now()
    const rect = player.canvas.getBoundingClientRect()
    const dpr = Math.min(2, devicePixelRatio || 1)
    const W = Math.round(innerWidth * dpr),
      H = Math.round(innerHeight * dpr)
    if (overlay.width !== W || overlay.height !== H) Object.assign(overlay, { width: W, height: H })
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    const camera = player.camera
    camera.updateMatrixWorld()
    p.object.updateWorldMatrix(true, false)
    const pxPerM = (() => {
      // the scale of a metre at the character, for arrow sizes
      if (!toScreen(state.joints[0]?.at ?? [0, 0, 0], p.object, camera, rect, A)) return 0
      const q = state.joints[0]?.at ?? [0, 0, 0]
      if (!toScreen([q[0], q[1] + 1, q[2]], p.object, camera, rect, B)) return 0
      return Math.hypot(B[0] - A[0], B[1] - A[1])
    })()
    ctx.lineCap = 'round'
    if (p.overlay && layers.includes('bones')) {
      ctx.strokeStyle = 'rgba(216,207,180,0.9)'
      ctx.lineWidth = 2.5
      for (const b of state.bones) if (toScreen(b.a, p.object, camera, rect, A) && toScreen(b.b, p.object, camera, rect, B)) {
        ctx.beginPath()
        ctx.moveTo(A[0], A[1])
        ctx.lineTo(B[0], B[1])
        ctx.stroke()
      }
    }
    if (layers.includes('muscles')) {
      for (const m of state.muscles) {
        // a muscle with no line of action: a dot in a row under its joint, its size by force
        if (m.mark && toScreen(m.at, p.object, camera, rect, A)) {
          ctx.fillStyle = toSrgb(heat(m.activation))
          ctx.beginPath()
          ctx.arc(A[0] + 7 * (m.mark[0] - (m.mark[1] - 1) / 2), A[1] + 10, 1.8 + 3 * Math.sqrt(m.force_share ?? 0.1), 0, Math.PI * 2)
          ctx.fill()
        }
        if (!m.drawn) continue
        const colour = toSrgb(heat(m.activation))
        // the line of action, origin to insertion
        if (toScreen(m.origin, p.object, camera, rect, A) && toScreen(m.insertion, p.object, camera, rect, B)) {
          ctx.strokeStyle = 'rgba(255,255,255,0.28)'
          ctx.lineWidth = 1
          ctx.setLineDash([3, 3])
          ctx.beginPath()
          ctx.moveTo(A[0], A[1])
          ctx.lineTo(B[0], B[1])
          ctx.stroke()
          ctx.setLineDash([])
        }
        // the arrow at the belly, toward the origin, its length and head by force
        const L = 0.45 * m.span * (0.3 + 0.7 * Math.min(1, m.force_share))
        const tip = [m.belly[0] + m.direction[0] * L, m.belly[1] + m.direction[1] * L, m.belly[2] + m.direction[2] * L]
        if (toScreen(m.belly, p.object, camera, rect, A) && toScreen(tip, p.object, camera, rect, B)) {
          const size = Math.max(5, Math.min(16, 4 + 12 * m.force_share)) * Math.min(1.4, Math.max(0.6, pxPerM / 12))
          arrow(A[0], A[1], B[0], B[1], size, colour)
        }
      }
    }
    if (layers.includes('joints')) {
      for (const j of state.joints) {
        if (!toScreen(j.at, p.object, camera, rect, A)) continue
        const r = j.reach * 0.7
        const pt = (angle) => {
          const d = jointDirection(j, angle)
          return toScreen([j.at[0] + d[0] * r, j.at[1] + d[1] * r, j.at[2] + d[2] * r], p.object, camera, rect, [0, 0])
        }
        // the limit sector, lo to hi
        ctx.beginPath()
        ctx.moveTo(A[0], A[1])
        for (let k = 0; k <= 12; k++) {
          const q = pt(j.lo + ((j.hi - j.lo) * k) / 12)
          if (q) ctx.lineTo(q[0], q[1])
        }
        ctx.closePath()
        ctx.fillStyle = 'rgba(63,211,230,0.13)'
        ctx.strokeStyle = 'rgba(63,211,230,0.55)'
        ctx.lineWidth = 1
        ctx.fill()
        ctx.stroke()
        // rest (dashed) and now (solid needle)
        const rest = pt(j.rest),
          now = pt(j.angle)
        if (rest) {
          ctx.setLineDash([2, 3])
          ctx.beginPath()
          ctx.moveTo(A[0], A[1])
          ctx.lineTo(rest[0], rest[1])
          ctx.stroke()
          ctx.setLineDash([])
        }
        if (now) {
          const out = j.angle < j.lo || j.angle > j.hi
          ctx.strokeStyle = out ? '#ff5a3c' : '#bff8ff'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(A[0], A[1])
          ctx.lineTo(now[0], now[1])
          ctx.stroke()
        }
      }
    }
    // the chosen part
    const x = selected && partsOf(state).find((y) => y.id === selected)
    if (x && toScreen(pointOf(x), p.object, camera, rect, C)) {
      if (x.sites && layers.includes('muscles')) {
        // A measurement overlay only. Keep all shading and pose in the shared renderer.
        ctx.save()
        ctx.strokeStyle = '#78f2dc'
        ctx.lineWidth = 2
        ctx.shadowColor = '#082a33'
        ctx.shadowBlur = 4
        ctx.setLineDash([4, 3])
        for (let i = 0; i < x.sites.length; i++) {
          if (!toScreen(x.sites[i], p.object, camera, rect, A)) continue
          if (i && toScreen(x.sites[i-1], p.object, camera, rect, B)) {
            ctx.beginPath()
            ctx.moveTo(B[0], B[1])
            ctx.lineTo(A[0], A[1])
            ctx.stroke()
          }
          ctx.fillStyle = i === 0 ? '#fff' : i === x.sites.length-1 ? '#78f2dc' : '#ffc675'
          ctx.beginPath()
          ctx.arc(A[0], A[1], 4, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(C[0], C[1], 11, 0, Math.PI * 2)
      ctx.stroke()
      ctx.font = '600 12px system-ui, sans-serif'
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = 'rgba(0,0,0,0.8)'
      ctx.shadowBlur = 3
      // the label goes to the left of the ring when it would run off the right edge
      const w = ctx.measureText(x.name).width
      ctx.fillText(x.name, C[0] + 14 + w > rect.width - 4 ? C[0] - 14 - w : C[0] + 14, C[1] - 8)
      ctx.shadowBlur = 0
    }
    stats.overlayMs = performance.now() - t0
  }

  // ---------- tap a part in the view
  let down = null
  player.canvas.addEventListener('pointerdown', (e) => {
    if (open) down = { x: e.clientX, y: e.clientY, t: e.timeStamp }
  })
  player.canvas.addEventListener('pointerup', (e) => {
    if (!open || !down) return
    const d = down
    down = null
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || e.timeStamp - d.t > 350) return
    const p = current()
    const state = p?.state
    if (!state) return
    const rect = player.canvas.getBoundingClientRect()
    const on = layersOf(lookNow().anatomy ?? '')
    let best = null,
      bestD = 36
    for (const x of partsOf(state)) {
      if (on.length && !on.includes(LAYER_OF[x.kind])) continue
      if (!toScreen(pointOf(x), p.object, player.camera, rect, A)) continue
      const dist = Math.hypot(A[0] - e.clientX, A[1] - e.clientY)
      if (dist < bestD) {
        bestD = dist
        best = x.id
      }
    }
    if (best) {
      select(best)
      part.value = best
    }
  })

  // ---------- each frame (main.js afterFrame): the look on the shown character, the overlay, the readout
  function frame() {
    const ps = providers()
    if (!ps.size) {
      if (open && overlay.width) ctx.clearRect(0, 0, overlay.width, overlay.height)
      return
    }
    const t0 = performance.now()
    const p = current()
    const l = player.world?.anatomyLook
    const look = l ? { skin: l.skin, layers: layersOf(l.anatomy ?? '') } : PLAIN_LOOK
    for (const x of ps.values()) {
      x.apply(x === p ? look : PLAIN_LOOK)
      x.watch(open && x === p)
    }
    if (!open) return
    if (!p) {
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      return
    }
    const state = p.state ?? p.read()
    stats.frames++
    fillParts(state)
    drawOverlay(p, state, look.layers)
    const now = performance.now()
    if (now - lastReadout > 250) {
      lastReadout = now
      showReadout(state)
      sync()
    }
    stats.ms = performance.now() - t0
  }

  // ---------- the WebMCP read tool
  const toolList = [
    {
      name: 'get_anatomy',
      readOnly: true,
      description:
        'The anatomy of a character as data (the same state the Anatomy panel shows): bones (ends, length, mass, density), joints (socket type, angle, rest, limits, rate, torque), muscles (activation 0..1, motor command, force in newtons and share of peak, length and rest length of the muscle-tendon unit, fibre length ratio, the direction of contraction from insertion toward origin, belly position), tendons (tension, length and rest length) and fat pads (home, position, displacement and lag from rest). Positions are in the character\'s own frame (metres, +Y up, +Z forward). Also the panel (open, character, skin solid|ghost|off, inner layers) and the character\'s clock (paused, rate). character: an id or name from list_characters (default: the panel\'s, or the world\'s first); kinds: a subset of bones, joints, muscles, sinew, fat; part: one part id; search: only parts with this text in the id or name; offset and limit: one page. A character with a tree and no bones or muscles gives has and a note.',
      inputSchema: {
        type: 'object',
        properties: {
          character: { type: 'string', description: 'Character id or name (crumble, parkie-17, crowd for the nearest person in full detail, jellyfish)', maxLength: 64 },
          kinds: { type: 'array', items: { type: 'string', enum: ['bones', 'joints', 'muscles', 'sinew', 'fat'] }, maxItems: 5 },
          part: { type: 'string', description: 'One part id (from an earlier answer)', maxLength: 64 },
          search: { type: 'string', description: 'Text in the id or name of a part', maxLength: 64 },
          offset: { type: 'integer', minimum: 0, description: 'First part to give (default 0)' },
          limit: { type: 'integer', minimum: 1, maximum: 500, description: 'The most parts to give (default: all)' },
        },
        additionalProperties: false,
      },
      run(args) {
        const ps = providers()
        if (!shown().length) throw new Error('No character in this world has anatomy. ' + WHO_HAS)
        const e = args.character == null ? item() : entities.find(args.character)
        const p = e?.provider ?? (args.character == null ? current() : ps.get(String(args.character).toLowerCase()))
        if (!p && !e) throw new Error('Unknown character ' + JSON.stringify(args.character) + '. With anatomy here: ' + [...ps.keys()].join(', ') + '.')
        if (!p) return { character: e.id, name: e.name, ...entities.describe(e), note: 'No bones or muscles are made for ' + e.name + '. lucid_list_slots reads the shapes of the selected character; get_person_layers gives its parts.' }
        const state = p.read()
        const l = lookNow()
        return {
          ...pageAnatomy(anatomySummary(state, { kinds: args.kinds ?? null, part: args.part ?? null }), args),
          panel: { open, character: item()?.id ?? null, skin: l.skin, layers: layersOf(l.anatomy ?? ''), link: 'panel=anatomy&follow=' + p.id + ' in the route hash; the look is comp= (P.character.skin:c35.bones:c100)' },
          clock: p.clock.fixed ? { own: false, note: 'runs on its crowd’s clock' } : { paused: p.clock.paused, rate: p.clock.rate },
        }
      },
    },
  ]
  async function call(name, args = {}, caller = PERSON) {
    const t = toolList.find((x) => x.name === name)
    if (!t) throw new Error('Unknown tool ' + name + '. Tools: ' + toolList.map((x) => x.name).join(', '))
    const problem = checkArgs(t.inputSchema, args ?? {})
    if (problem) throw new Error(problem)
    return t.run(args ?? {}, caller)
  }
  const result = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data })
  const failure = (message) => ({ content: [{ type: 'text', text: 'Error: ' + message }], structuredContent: { error: message }, isError: true })
  const webmcp = registerTools((signal) =>
    toolList.map((t) => ({
      name: t.name,
      description: t.description + ' (Lucid Goose anatomy)',
      inputSchema: t.inputSchema,
      annotations: { readOnlyHint: t.readOnly, title: t.name.replace(/_/g, ' ') },
      async execute(input) {
        if (signal?.aborted) return failure('The anatomy tools are disconnected.')
        try {
          return result(await call(t.name, input ?? {}, BROWSER_AGENT))
        } catch (e) {
          return failure(String(e?.message || e))
        }
      },
    })),
  )

  /** For the long-press card: an Anatomy button when the hit is a character with anatomy or with a tree. */
  function cardActions(hit) {
    const e = entities.of(hit)
    if (!entities.opens(e)) return []
    const run = async () => {
      await entities.select(e.id)
      openPanel(e.id, { look: true, follow: !!e.provider && !e.own })
    }
    return [{ label: 'Anatomy', title: e.provider ? 'Show ' + e.name + '’s bones, sinew, fat and muscles' : 'Show how ' + e.name + ' is made', run }]
  }
  /** For the long-press card: the character's name, or null. */
  const cardName = (hit) => entities.of(hit)?.name ?? null

  return {
    open: openPanel,
    close,
    frame,
    cardActions,
    cardName,
    get isOpen() {
      return open
    },
    available: () => shown().length > 0,
    choose: (id) => { targetId = id },
    status: () => ({ open, character: item()?.id ?? null, look: lookNow(), selected, ...stats }),
    select,
    tools: { tools: toolList.map(({ name, description, inputSchema, readOnly }) => ({ name, description, inputSchema, readOnly })), call, webmcp },
  }
}
