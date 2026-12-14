// Place layers: places added by people and communities, as KML does, that need
// not match agreed space-time. Each item has a geometry in a named CRS (WGS 84
// by default) or none, a time interval in a named time system (time-systems.js)
// or none, a status shown to the person for anything not "existing", content
// (name, text, a glTF model) and a source, licence and credit line.
// Readers: KML (Placemark Point, LineString, Polygon, MultiGeometry, LookAt,
// TimeSpan, TimeStamp), a JSON-LD manifest with an inline "@vocab" only, and
// Moglob's hosted model manifest version 1 (londat docklands/layers/riverside-south.js).
// Loading: same-origin files only; nothing is fetched from another origin and
// the visitor's location is never sent. Design: docs/time-and-place-layers-20261214.md.
// Tests: tests/place-layers.test.js.
import { TIME_SYSTEMS } from './time-systems.js'

export const STATUSES = Object.freeze([
  'existing',
  'proposal',
  'historical',
  'reconstruction',
  'artistic',
  'fictional',
  'memory',
])
// Words other formats use for the same status.
const STATUS_ALIASES = {
  proposed: 'proposal',
  planned: 'proposal',
  planning: 'proposal',
  application: 'proposal',
  demolished: 'historical',
  former: 'historical',
  historic: 'historical',
  reconstructed: 'reconstruction',
  art: 'artistic',
  imaginary: 'fictional',
  fiction: 'fictional',
  story: 'fictional',
  remembered: 'memory',
  built: 'existing',
  exists: 'existing',
}
/** A status name from a file, or null when unknown. */
export function normaliseStatus(s) {
  if (typeof s !== 'string') return null
  const k = s.trim().toLowerCase()
  if (STATUSES.includes(k)) return k
  return STATUS_ALIASES[k] ?? null
}
/** The visible label for a status: null for "existing", else the status name. */
export const statusLabel = (status) => (status && status !== 'existing' ? status : null)

// Fields of a source file that never enter a layer item (glitchcan-minigam
// CLAUDE.md data ethics: no personal, memorial or sponsorship content from
// public datasets). The readers below keep only the fields they name; this
// list is a second check on extended data.
const FORBIDDEN = /sponsor|memorial|dedicat|funder|in memory|obituar|owner_name|resident|occupant/i

const isUrlHttp = (u) => /^https?:$/.test(u.protocol)
/** True when url (resolved against base) is on the same origin as base and http(s). */
export function sameOrigin(url, base) {
  try {
    const b = new URL(base)
    const u = new URL(url, b)
    return u.origin === b.origin && isUrlHttp(u)
  } catch {
    return false
  }
}

// ---------- time intervals
/** Parse an interval bound: an ISO 8601 date or time, or a year; ms or null. */
export function boundMs(v, end = false) {
  if (v == null || v === '') return null
  const s = String(v).trim()
  let m = /^(-?\d{4})$/.exec(s)
  if (m) return Date.UTC(+m[1] + (end ? 1 : 0), 0, 1) - (end ? 1 : 0)
  m = /^(-?\d{4})-(\d\d)$/.exec(s)
  if (m) return Date.UTC(+m[1], +m[2] - 1 + (end ? 1 : 0), 1) - (end ? 1 : 0)
  m = /^(-?\d{4})-(\d\d)-(\d\d)$/.exec(s)
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3] + (end ? 1 : 0)) - (end ? 1 : 0)
  const t = Date.parse(s)
  return Number.isFinite(t) ? t : null
}
function interval(when) {
  if (!when || typeof when !== 'object') return null
  const time_system = when.time_system ?? 'iso8601'
  if (!TIME_SYSTEMS[time_system]) return null
  const out = { time_system, start: when.start ?? null, end: when.end ?? null }
  if (when.basis) out.basis = String(when.basis)
  return out.start == null && out.end == null && !when.moment ? null : out
}
/**
 * Is an item shown at this clock? clock: { time_system, instant (ms or null) }.
 * An item with no interval is always shown. An iso8601 interval is compared
 * with the instant, or with now when the clock is a look (no instant). An
 * interval in a system the clock cannot compare is shown, with that reason.
 */
export function gate(when, clock = {}, now = Date.now()) {
  if (!when) return { shown: true, why: 'no time interval' }
  if (when.time_system !== 'iso8601')
    return { shown: true, why: 'interval in ' + when.time_system + ', which this clock cannot compare' }
  const t = Number.isFinite(clock.instant) ? clock.instant : now
  const basis = Number.isFinite(clock.instant)
    ? 'the set instant'
    : 'today (the clock is a look, not an instant)'
  const a = boundMs(when.start),
    b = boundMs(when.end, true)
  if (a != null && t < a) return { shown: false, why: 'before ' + when.start + ' (' + basis + ')' }
  if (b != null && t > b) return { shown: false, why: 'after ' + when.end + ' (' + basis + ')' }
  return { shown: true, why: 'inside the interval (' + basis + ')' }
}

// ---------- items
function item(fields, layer) {
  const status = normaliseStatus(fields.status) ?? layer.status ?? 'existing'
  return {
    id: String(fields.id ?? layer.id + '-' + layer.count++),
    layer: layer.id,
    name: fields.name ? String(fields.name).slice(0, 120) : null,
    text: fields.text ? String(fields.text).slice(0, 2000) : null,
    status,
    status_label: statusLabel(status),
    geometry: fields.geometry ?? null,
    look_at: fields.look_at ?? null,
    when: interval(fields.when) ?? layer.when ?? null,
    model: fields.model ?? null,
    height_m: Number.isFinite(fields.height_m) ? fields.height_m : null,
    heading_deg: Number.isFinite(fields.heading_deg) ? fields.heading_deg : 0,
    altitude_mode: fields.altitude_mode ?? 'relativeToGround',
    note: fields.note ?? layer.note ?? null,
    source: fields.source ?? layer.source ?? null,
    licence: fields.licence ?? layer.licence ?? null,
    credit: fields.credit ?? layer.credit ?? null,
  }
}
function layerHead(meta) {
  return {
    id: meta.id,
    label: meta.label ?? meta.id,
    status: normaliseStatus(meta.status) ?? null,
    note: meta.note ?? null,
    source: meta.source ?? null,
    licence: meta.licence ?? null,
    credit: meta.credit ?? null,
    when: interval(meta.when),
    count: 0,
  }
}
const finish = (head, items) => {
  const { count, ...rest } = head
  return { ...rest, items }
}

// ---------- Moglob hosted model manifest, version 1
/** Moglob's manifest v1 ({version: 1, models: [...]}) -> a layer. url: the manifest's URL. */
export function readHostedManifest(json, url, meta = {}) {
  if (json?.version !== 1 || !Array.isArray(json.models)) throw Error('Unsupported model layer manifest')
  const head = layerHead({
    status: 'proposal',
    // Moglob shows its proposals for years from 2026 (riverside-south.js sync()).
    when: {
      time_system: 'iso8601',
      start: '2026',
      basis: "Moglob's rule: proposals show for years from 2026",
    },
    ...meta,
  })
  const items = []
  for (const p of json.models) {
    if (typeof p.model !== 'string' || !Number.isFinite(p.longitude) || !Number.isFinite(p.latitude))
      continue
    if (Math.abs(p.longitude) > 180 || Math.abs(p.latitude) > 90) continue
    const model = new URL(p.model, url)
    if (!sameOrigin(model.href, url)) continue // a model is hosted with its manifest
    const source = typeof p.source === 'string' && /^https?:\/\//.test(p.source) ? p.source : head.source
    items.push(
      item(
        {
          id: p.id,
          name: p.name,
          status: p.status,
          text: [
            p.architect ? 'Architect: ' + p.architect : null,
            p.announced ? 'Announced ' + p.announced : null,
            Number.isFinite(p.height) ? p.height + ' m reported height' : null,
            p.estimates ?? null,
          ]
            .filter(Boolean)
            .join('. '),
          geometry: {
            type: 'Point',
            crs: 'EPSG:4326',
            coordinates: [p.longitude, p.latitude, p.altitude || 0],
          },
          altitude_mode: p.altitudeMode === 'absolute' ? 'absolute' : 'relativeToGround',
          heading_deg: p.heading || 0,
          height_m: p.height,
          model: model.href,
          source,
        },
        head,
      ),
    )
  }
  return finish(head, items)
}

// ---------- JSON-LD manifest, inline @vocab only
/**
 * A place layer in JSON-LD with "@context": {"@vocab": "<IRI>"} and nothing
 * else (repository rule: no remote or shared context). With only @vocab the
 * compact form's keys are the vocabulary terms, so the reader needs no
 * expansion and no JSON-LD processor.
 */
export function readJsonLd(json, url, meta = {}) {
  const ctx = json?.['@context']
  if (!ctx || typeof ctx !== 'object' || Array.isArray(ctx))
    throw Error('JSON-LD place layer needs "@context": {"@vocab": "<IRI>"} inline (no remote context)')
  const keys = Object.keys(ctx)
  if (
    keys.length !== 1 ||
    keys[0] !== '@vocab' ||
    typeof ctx['@vocab'] !== 'string' ||
    !/^https?:\/\//.test(ctx['@vocab'])
  )
    throw Error('JSON-LD place layer: the context may hold only an inline "@vocab" IRI')
  if (!Array.isArray(json.items)) throw Error('JSON-LD place layer needs an "items" array')
  const head = layerHead({
    id: json.id ?? meta.id,
    label: json.name ?? meta.label,
    status: json.status ?? meta.status,
    note: json.note ?? meta.note,
    source: json.source ?? meta.source,
    licence: json.licence ?? json.license ?? meta.licence,
    credit: json.credit ?? meta.credit,
    when: json.when ?? meta.when,
  })
  const items = []
  for (const it of json.items) {
    if (!it || typeof it !== 'object') continue
    let geometry = null
    const g = it.geometry
    if (g && typeof g === 'object') {
      const crs = g.crs ?? 'EPSG:4326'
      if (!['EPSG:4326', 'wgs84', 'wgs_84'].includes(crs)) continue // only WGS 84 is drawn in this step
      if (['Point', 'LineString', 'Polygon'].includes(g.type) && Array.isArray(g.coordinates))
        geometry = { type: g.type, crs: 'EPSG:4326', coordinates: g.coordinates }
    }
    let model = null
    if (typeof it.model === 'string') {
      const m = new URL(it.model, url)
      if (sameOrigin(m.href, url)) model = m.href
    }
    items.push(
      item(
        {
          id: it.id,
          name: it.name,
          text: it.text,
          status: it.status,
          geometry,
          when: it.when,
          model,
          height_m: it.height_m,
          heading_deg: it.heading_deg,
          note: it.note,
          source: it.source,
          licence: it.licence ?? it.license,
          credit: it.credit,
        },
        head,
      ),
    )
  }
  return finish(head, items)
}

// ---------- KML 2.2
const children = (el, name) =>
  el ? Array.from(el.childNodes).filter((c) => c.nodeType === 1 && (!name || c.localName === name)) : []
const child = (el, name) => children(el, name)[0] ?? null
const text = (el, name) => {
  const c = child(el, name)
  return c ? c.textContent.trim() : null
}
const num = (el, name) => {
  const t = text(el, name)
  const v = t == null || t === '' ? NaN : Number(t)
  return Number.isFinite(v) ? v : null
}
function coords(el) {
  const t = text(el, 'coordinates')
  if (!t) return []
  const out = []
  for (const tuple of t.split(/\s+/)) {
    if (!tuple) continue
    const p = tuple.split(',').map(Number)
    if (p.length < 2 || !p.every(Number.isFinite)) continue
    if (Math.abs(p[0]) > 180 || Math.abs(p[1]) > 90) continue
    out.push(p.length > 2 ? [p[0], p[1], p[2]] : [p[0], p[1]])
  }
  return out
}
function geometries(el, out = []) {
  for (const g of children(el)) {
    const altitude_mode = text(g, 'altitudeMode') ?? 'clampToGround'
    if (g.localName === 'Point') {
      const c = coords(g)
      if (c.length) out.push({ type: 'Point', crs: 'EPSG:4326', coordinates: c[0], altitude_mode })
    } else if (g.localName === 'LineString') {
      const c = coords(g)
      if (c.length > 1) out.push({ type: 'LineString', crs: 'EPSG:4326', coordinates: c, altitude_mode })
    } else if (g.localName === 'Polygon') {
      const ring = (b) => coords(child(b, 'LinearRing'))
      const outer = ring(child(g, 'outerBoundaryIs'))
      if (outer.length > 2)
        out.push({
          type: 'Polygon',
          crs: 'EPSG:4326',
          coordinates: [
            outer,
            ...children(g, 'innerBoundaryIs')
              .map(ring)
              .filter((r) => r.length > 2),
          ],
          altitude_mode,
        })
    } else if (g.localName === 'MultiGeometry') geometries(g, out)
  }
  return out
}
function lookAt(el) {
  const l = child(el, 'LookAt')
  if (!l) return null
  const lon = num(l, 'longitude'),
    lat = num(l, 'latitude')
  if (lon == null || lat == null) return null
  return {
    crs: 'EPSG:4326',
    lon,
    lat,
    altitude_m: num(l, 'altitude') ?? 0,
    heading_deg: num(l, 'heading') ?? 0,
    tilt_deg: num(l, 'tilt') ?? 0,
    range_m: num(l, 'range'),
  }
}
function kmlWhen(el) {
  const span = child(el, 'TimeSpan')
  if (span) return { time_system: 'iso8601', start: text(span, 'begin'), end: text(span, 'end') }
  const stamp = child(el, 'TimeStamp')
  if (stamp) {
    const w = text(stamp, 'when')
    return w ? { time_system: 'iso8601', start: w, end: w } : null
  }
  return null
}
// ExtendedData: only these names are read; everything else is dropped.
const KML_DATA = ['status', 'licence', 'license', 'credit', 'source', 'note', 'time_system']
function extended(el) {
  const out = {}
  for (const d of children(child(el, 'ExtendedData'), 'Data')) {
    const name = (d.getAttribute('name') ?? '').trim().toLowerCase()
    if (!KML_DATA.includes(name) || FORBIDDEN.test(name)) continue
    const v = text(d, 'value')
    if (v && !FORBIDDEN.test(v)) out[name === 'license' ? 'licence' : name] = v.slice(0, 400)
  }
  return out
}
/** HTML of a KML description -> plain text (inert: scripts do not run, images do not load). */
function plain(s, DOMParserImpl) {
  if (!s) return null
  if (!/[<&]/.test(s)) return s
  const P = DOMParserImpl ?? globalThis.DOMParser
  try {
    const doc = new P().parseFromString('<!doctype html><body>' + s, 'text/html')
    for (const tag of ['script', 'style'])
      for (const el of Array.from(doc.getElementsByTagName(tag))) el.parentNode?.removeChild(el)
    return (doc.body?.textContent ?? doc.documentElement?.textContent ?? s).replace(/\s+/g, ' ').trim()
  } catch {
    return s
  }
}
/**
 * KML text -> a layer. DOMParser: the browser's, or one passed in (tests).
 * Placemarks anywhere under Document and Folder; the Document's own
 * ExtendedData gives the layer's status, licence, credit and source.
 */
export function readKml(source, url, meta = {}, DOMParserImpl = globalThis.DOMParser) {
  if (!DOMParserImpl) throw Error('No XML parser here (DOMParser)')
  const doc = new DOMParserImpl().parseFromString(source, 'application/xml')
  const root = doc.documentElement
  if (!root || root.localName !== 'kml' || doc.getElementsByTagName('parsererror').length)
    throw Error('Not a KML document')
  const document =
    children(root).find((c) => c.localName === 'Document' || c.localName === 'Folder') ?? root
  const docData = extended(document)
  const head = layerHead({
    label: text(document, 'name') ?? meta.label,
    ...meta,
    ...Object.fromEntries(Object.entries(docData).filter(([k]) => k !== 'time_system')),
  })
  if (!head.id) head.id = meta.id ?? 'kml'
  const items = []
  const walk = (el) => {
    for (const c of children(el)) {
      if (c.localName === 'Document' || c.localName === 'Folder') walk(c)
      else if (c.localName === 'Placemark') {
        const data = extended(c)
        const geoms = geometries(c)
        const fields = {
          id: c.getAttribute('id') || undefined,
          name: text(c, 'name'),
          text: plain(text(c, 'description'), meta.htmlParser),
          status: data.status,
          look_at: lookAt(c),
          when: kmlWhen(c),
          note: data.note,
          source: data.source,
          licence: data.licence,
          credit: data.credit,
        }
        if (!geoms.length) items.push(item({ ...fields, geometry: null }, head))
        else
          geoms.forEach((g, i) =>
            items.push(
              item(
                {
                  ...fields,
                  id: fields.id ? (geoms.length > 1 ? fields.id + '-' + i : fields.id) : undefined,
                  geometry: g,
                  altitude_mode: g.altitude_mode,
                },
                head,
              ),
            ),
          )
      }
    }
  }
  walk(document)
  return finish(head, items)
}

/** Read a fetched file into a layer by kind ('kml', 'jsonld', 'moglob-models-v1') or by name. */
export function readLayer(kind, body, url, meta = {}, DOMParserImpl) {
  const k = kind ?? (/\.kml$/i.test(new URL(url).pathname) ? 'kml' : null)
  if (k === 'kml') return readKml(body, url, meta, DOMParserImpl)
  const json = typeof body === 'string' ? JSON.parse(body) : body
  if (k === 'moglob-models-v1' || (k == null && json?.version === 1 && Array.isArray(json.models)))
    return readHostedManifest(json, url, meta)
  if (k === 'jsonld' || (k == null && json?.['@context'])) return readJsonLd(json, url, meta)
  throw Error('Unknown place layer format')
}

/** One credit line for a layer: its label, status, note, credit, source and licence. */
export function creditLine(layer) {
  const parts = [layer.label]
  const statuses = [...new Set(layer.items.map((i) => i.status_label).filter(Boolean))]
  if (statuses.length) parts[0] += ' (' + statuses.join(', ') + ')'
  if (layer.note) parts.push(layer.note)
  if (layer.credit) parts.push(layer.credit)
  if (layer.source) parts.push('Source: ' + layer.source)
  parts.push('Licence: ' + (layer.licence ?? 'not stated'))
  return parts.join('. ').replace(/\.\./g, '.') + '.'
}
