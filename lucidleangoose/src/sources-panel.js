// The "i" button and the Sources panel: a credit to the sources of the current
// world and view, built from the registry (engine/sources.js). The only text
// kept over the view is the short "© OpenStreetMap" link that the OSMF
// attribution guidelines ask for on an interactive map; it folds into the "i"
// after five seconds or at the first touch of the view.
// Design and licence clauses: docs/sources-and-credits-20261214.md.
import './sources-panel.css'
import { creditStrip, sourcesOf, visibleCredits } from './engine/sources.js'

const FOLD_MS = 5000

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v)
  e.append(...children.filter((c) => c != null))
  return e
}
const link = (href, text) =>
  href ? el('a', { href, target: '_blank', rel: 'noopener' }, text) : el('span', {}, text)

/** One list item for a source. */
export function sourceItem(s) {
  const li = el('li', { class: 'source' })
  li.append(el('h3', {}, s.name))
  if (s.provides) li.append(el('p', { class: 'provides' }, s.provides))
  if (s.status?.length)
    li.append(el('p', { class: 'status' }, 'Status: ' + s.status.join(', ') + (s.note ? '. ' + s.note : '')))
  if (s.attribution) li.append(el('p', { class: 'attribution' }, s.attribution))
  const links = el('p', { class: 'links' })
  links.append(link(s.licence?.url, s.licence?.name ?? 'Licence to be confirmed by the owner'))
  if (s.homepage) links.append(' · ', link(s.homepage, 'Source'))
  li.append(links)
  return li
}

/** Fill the panel's list for a list of sources. */
export function renderSources(list, ul) {
  ul.replaceChildren(...list.map(sourceItem))
}

/**
 * Draw a picture of the view with a credit strip in a margin under it (not over
 * the image). Returns a canvas; the caller saves or prints it.
 */
export function withCreditStrip(source, list, { scale = 1 } = {}) {
  const w = source.width,
    h = source.height
  const pad = Math.round(10 * scale),
    size = Math.max(11, Math.round(12 * scale)),
    line = Math.round(size * 1.35)
  const out = document.createElement('canvas')
  const ctx = out.getContext('2d')
  ctx.font = size + 'px Inter, system-ui, sans-serif'
  const words = ('Sources: ' + creditStrip(list)).split(' ')
  const lines = []
  let cur = ''
  for (const word of words) {
    const next = cur ? cur + ' ' + word : word
    if (ctx.measureText(next).width > w - 2 * pad && cur) {
      lines.push(cur)
      cur = word
    } else cur = next
  }
  if (cur) lines.push(cur)
  out.width = w
  out.height = h + pad * 2 + lines.length * line
  ctx.fillStyle = '#10151f'
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(source, 0, 0)
  ctx.font = size + 'px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#e8edf3'
  ctx.textBaseline = 'top'
  lines.forEach((t, i) => ctx.fillText(t, pad, h + pad + i * line))
  return out
}

/**
 * Mount the "i", the folding OSM line and the dialog. getWorld() returns the
 * current world; getCanvas() the canvas that holds the last frame.
 */
export function sourcesPanel({ getWorld, getCanvas, viewport, note = () => null, vr = () => null }) {
  const button = document.querySelector('#sources-info')
  const osm = document.querySelector('#sources-osm')
  const dialog = document.querySelector('#sources-panel')
  const ul = dialog.querySelector('ul')
  const save = dialog.querySelector('#sources-save')
  let foldTimer = 0,
    pending = false
  const current = () => (getWorld() ? sourcesOf(getWorld()) : [])

  function fold() {
    clearTimeout(foldTimer)
    pending = false
    osm.hidden = true
  }
  /** On a new world: show the minimum visible credit, then fold it into the "i". */
  function worldChanged() {
    const needs = visibleCredits(current())
    clearTimeout(foldTimer)
    osm.hidden = !needs.length
    // The 5 s start at the first drawn frame of the world (shown()), not while it loads.
    pending = needs.length > 0
    if (needs.length) osm.replaceChildren(...needs.map((v) => link(v.url, v.text)))
    if (dialog.open) render()
  }
  for (const type of ['pointerdown', 'wheel']) viewport.addEventListener(type, fold, { passive: true })

  // A discreet line about the renderer when it is not WebGPU (docs/webgl2-fallback-20261215.md).
  function render() {
    renderSources(current(), ul)
    const text = note()
    if (text) ul.append(el('li', { class: 'source renderer' }, el('h3', {}, 'Renderer'), el('p', { class: 'provides' }, text)))
    // Why there is no VR button, or why it is disabled (xr-ui.js xrReason).
    const why = vr()
    if (why) ul.append(el('li', { class: 'source renderer' }, el('h3', {}, 'VR'), el('p', { class: 'provides' }, why)))
  }
  button.addEventListener('click', () => {
    render()
    fold()
    dialog.showModal()
  })
  dialog.addEventListener('close', () => button.focus())
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close())
  // A click on the backdrop closes the sheet.
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close())
  save.addEventListener('click', () => {
    const canvas = getCanvas()
    if (!canvas) return
    withCreditStrip(canvas, current()).toBlob((blob) => {
      if (!blob) return
      const a = el('a', { href: URL.createObjectURL(blob), download: 'lucid-goose-view.png' })
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    }, 'image/png')
  })
  /** Called on each drawn frame; starts the fold timer once per world. */
  function shown() {
    if (!pending) return
    pending = false
    foldTimer = setTimeout(fold, FOLD_MS)
  }
  return { worldChanged, shown, list: current, fold }
}
