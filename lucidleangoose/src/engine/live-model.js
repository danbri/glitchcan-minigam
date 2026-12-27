// A tab-local REST interface. All clients, including WebMCP and the inspector,
// edit the same revision of the authored model. Animation never advances it.
import { indexSlots } from './lucid-slots.js'
import { sceneToSexpr, sexprToScene, sexprNumberLocations } from './lucid-sexpr.js'
import { withMaterials } from './materials.js'

const decode = (name) => name.replaceAll('~1', '/').replaceAll('~0', '~')
const parameter = /^\/params\/([^/]+)\/value(?:\/(\d+))?$/
const component = (bound, index) => (Array.isArray(bound) ? bound[index] : bound)

function details(slot, doc) {
  const [, key, axis] = parameter.exec(slot.pointer) ?? []
  if (!key) return { ...slot, ...(slot.pointer.startsWith('/channels/') ? { driven: true } : {}) }
  const name = decode(key),
    spec = doc.params[name]
  const result = { ...slot, parameter: name }
  for (const field of ['min', 'max']) {
    const limit = component(spec[field], axis)
    if (Number.isFinite(limit)) result[field] = limit
  }
  const step = component(spec.step, axis)
  if (Number.isFinite(step) && step > 0) result.step = step
  if (typeof spec.description === 'string') result.description = spec.description
  if (spec.physics || (doc.meridianWorld === 'dragon' && name.startsWith('sense'))) result.driven = true
  return result
}

// The gallery can edit a draft that has no active Live session. Only bind
// tokens whose parsed pointer and number still agree with the supplied model.
export function sourceNumbers(text, doc, index) {
  const parsed = sexprNumberLocations(text)
  doc ??= parsed.doc
  index ??= indexSlots(doc)
  const byPointer = new Map()
  for (const slot of index.slots) if (slot.type === 'number') byPointer.set(slot.pointer, slot)
  const matches = []
  for (const { start, end, value, pointer } of parsed.tokens) {
    const slot = byPointer.get(pointer)
    if (slot && Object.is(slot.value, value))
      matches.push(Object.freeze({ start, end, slot: Object.freeze(details(slot, doc)) }))
  }
  return Object.freeze(matches)
}

function validateBounds(doc) {
  for (const [name, spec] of Object.entries(doc.params ?? {})) {
    if (spec?.value === undefined) continue
    const values = Array.isArray(spec.value) ? spec.value : [spec.value]
    for (let i = 0; i < values.length; i++) {
      const value = values[i],
        lo = component(spec.min, i),
        hi = component(spec.max, i)
      if (
        Number.isFinite(value) &&
        ((Number.isFinite(lo) && value < lo) || (Number.isFinite(hi) && value > hi))
      )
        throw Error('Parameter ' + name + ' must be in range ' + (lo ?? '−∞') + ' … ' + (hi ?? '∞'))
    }
  }
}
function page(body, total, max, fallback) {
  const { offset = 0, limit = fallback } = body
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > max
  )
    throw Error('Expected a nonnegative offset and a limit between 1 and ' + max)
  return { offset, limit, total, next: offset + limit < total ? offset + limit : null }
}

// read() returns a lightweight {key,version,id,name,document()} descriptor.
// apply() validates and swaps synchronously. Only opening a model, and prepare(write), can await I/O: a world whose
// tree is made at its first use makes it there.
export function createModelAPI({ read, apply, models = [], open, blocked = () => null, prepare = null }) {
  let target,
    revision = 0,
    snapshot,
    index,
    source,
    numbers,
    scrub,
    opening = false
  const undo = [],
    redo = [],
    listeners = new Set()
  function fail(status, message) {
    throw Object.assign(new Error(message), { status, revision })
  }
  function writeBlock(owner) {
    if (opening) return 'Opening model'
    if (scrub && scrub !== owner) return 'Adjusting a value in Live edit'
    return blocked()
  }
  function status() {
    return {
      id: target?.id ?? null,
      name: target?.name ?? 'No model',
      editable: !!target?.document,
      blocked: writeBlock(),
      revision,
      canUndo: !!undo.length,
      canRedo: !!redo.length,
    }
  }
  function notify() {
    const state = Object.freeze(status())
    for (const fn of listeners)
      try {
        fn(state)
      } catch (error) {
        console.error(error)
      }
  }
  function refresh() {
    const current = read()
    if (
      current?.key === target?.key &&
      current?.version === target?.version &&
      current?.id === target?.id
    )
      return
    target = current
    scrub = undefined
    snapshot = index = source = numbers = undefined
    undo.length = redo.length = 0
    revision++
    notify()
  }
  function doc() {
    if (!target?.document) fail(404, 'No active Lucid model. Open a model from GET /models.')
    // a field model's s-expression carries its materials (materials.js), so an agent reads and edits them
    return (snapshot ??= withMaterials(target.document()))
  }
  const slots = () => (index ??= indexSlots(doc()))
  const text = () => (source ??= sceneToSexpr(doc()))
  function modelNumbers() {
    refresh()
    return (numbers ??= sourceNumbers(text(), doc(), slots()))
  }
  function find(path) {
    if (typeof path !== 'string' || !path) fail(400, 'Expected one exact scalar path')
    const slot = slots().select(path)
    if (slot.length !== 1 || slot[0].path !== path) fail(404, 'Use an exact scalar path from GET /slots')
    return slot[0]
  }
  function validate(next, before) {
    if (next.meridianWorld !== before.meridianWorld || next.fieldVersion !== before.fieldVersion)
      fail(422, 'Keep the current model binding and fieldVersion')
    validateBounds(next)
  }
  function swap(next, before, changes, mode) {
    try {
      apply(next, before, changes, mode)
    } finally {
      // A preview, or even a rollback inside apply(), can replace the actor.
      // Only commit() advances the authored snapshot and notifies clients.
      target = read()
    }
  }
  function commit(next, op, changes) {
    const before = doc()
    validate(next, before)
    const serialized = sceneToSexpr(next)
    if (serialized === text()) {
      scrub?.cancel()
      return status()
    }
    const nextIndex = indexSlots(next)
    // Validate the complete candidate before changing the renderer or history.
    const previous = { doc: before, source: text() }
    swap(next, before, changes)
    scrub = undefined
    if (op === 'undo') {
      undo.pop()
      redo.push(previous)
    } else {
      if (op === 'redo') redo.pop()
      else redo.length = 0
      undo.push(previous)
      if (undo.length > 24) undo.shift()
    }
    snapshot = next
    index = nextIndex
    source = serialized
    numbers = undefined
    revision++
    notify()
    return status()
  }
  function checkWrite(expected, owner) {
    if (!Number.isSafeInteger(expected)) fail(428, 'Include revision from GET /model')
    if (expected !== revision || (owner && owner !== scrub))
      fail(409, 'The model changed. Read its current revision before editing.')
    const reason = writeBlock(owner)
    if (reason) fail(423, reason)
  }
  // Render a drag against the committed tree. GET requests still see that tree,
  // and a second writer cannot accidentally capture an intermediate frame.
  function beginScrub(path, expected) {
    refresh()
    checkWrite(expected)
    const original = doc()
    const slot = details(find(path), original)
    if (slot.type !== 'number') fail(422, 'Expected a numeric slot')
    let rendered = original
    const gesture = {
      preview(value) {
        refresh()
        checkWrite(expected, gesture)
        const next = slots().patch([{ path, value }])
        validate(next, original)
        swap(next, rendered, [{ ...slot, value }], 'preview')
        rendered = next
      },
      commit(value) {
        refresh()
        try {
          checkWrite(expected, gesture)
          if (value === slot.value) return gesture.cancel()
          const next = slots().patch([{ path, value }])
          return commit(next, 'edit', [{ ...slot, value }])
        } catch (e) {
          if (scrub === gesture) restore()
          throw e
        }
      },
      cancel() {
        refresh()
        if (scrub === gesture) restore()
      },
    }
    function restore() {
      scrub = undefined
      if (rendered !== original) swap(original, rendered, [slot], 'cancel')
    }
    scrub = gesture
    return gesture
  }
  async function request(method, route, body = {}) {
    try {
      if (prepare && route !== '/models') await prepare(method !== 'GET' && route !== '/models/open' && body?.revision === revision)
      refresh()
      if (!body || typeof body !== 'object' || Array.isArray(body))
        fail(400, 'Expected a request object')
      const op = method + ' ' + route
      switch (op) {
        case 'GET /models':
          return { revision, models: structuredClone(models) }
        case 'GET /model':
          return status()
        case 'GET /source': {
          const full = text(),
            p = page(body, full.length, 2 ** 21, 16000)
          return { revision, ...p, source: full.slice(p.offset, p.offset + p.limit) }
        }
        case 'GET /slots': {
          let results = slots().select(body.xpath)
          if (body.search !== undefined) {
            if (typeof body.search !== 'string' || body.search.length > 1024)
              fail(400, 'Expected a short search string')
            const q = body.search.trim().toLowerCase()
            results = results.filter(
              (s) => s.path.toLowerCase().includes(q) || String(s.value).toLowerCase().includes(q),
            )
          }
          const p = page(body, results.length, 500, 40)
          return {
            revision,
            ...p,
            slots: results.slice(p.offset, p.offset + p.limit).map((s) => details(s, doc())),
          }
        }
        case 'GET /slot':
          return { revision, ...details(find(body.path), doc()) }
        case 'PUT /slot':
        case 'PATCH /slots':
        case 'POST /undo':
        case 'POST /redo':
        case 'PUT /source':
        case 'POST /models/open':
          break
        default:
          fail(404, 'Unknown live edit endpoint')
      }
      checkWrite(body.revision)
      if (op === 'POST /models/open') {
        if (!open || !models.some((m) => m.id === body.id))
          fail(404, 'Unknown model ID. See GET /models.')
        opening = true
        try {
          await open(body.id)
        } finally {
          opening = false
          refresh()
        }
        return status()
      }
      if (op === 'POST /undo' || op === 'POST /redo') {
        const entry = (op === 'POST /undo' ? undo : redo).at(-1)
        if (!entry) fail(409, 'No edit to ' + route.slice(1))
        return commit(entry.doc, route.slice(1))
      }
      if (op === 'PUT /source') return commit(sexprToScene(body.source), 'source')
      const changes = op === 'PUT /slot' ? [body] : body.changes
      if (!Array.isArray(changes) || !changes.length || changes.length > 512)
        fail(400, 'Provide 1 to 512 scalar changes')
      const next = slots().patch(changes)
      const touched = changes.map(({ path, value }) => ({ ...details(find(path), doc()), value }))
      return {
        ...commit(next, 'edit', touched),
        changes: touched.map(({ path, value }) => ({ path, value })),
      }
    } catch (error) {
      if (error.status) throw error
      fail(422, error.message)
    }
  }
  return {
    request,
    refresh,
    beginScrub,
    sourceNumbers: modelNumbers,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    get: (path) => request('GET', '/slot', { path }),
    put: (path, value, revision) => request('PUT', '/slot', { path, value, revision }),
    patch: (changes, revision) => request('PATCH', '/slots', { changes, revision }),
    select: (xpath, options) => request('GET', '/slots', { ...options, xpath }),
  }
}
