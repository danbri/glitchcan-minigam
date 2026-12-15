// WebMCP bridges the tab's model API. Clients receive only the operations
// below. They never supply a URL, method, JavaScript callback or code to run.
const revision = {
  type: 'integer',
  minimum: 0,
  description: 'Current revision from lucid_get_model or the last result. Read again after a conflict.',
}
const path = {
  type: 'string',
  minLength: 1,
  description: 'One exact absolute path returned by lucid_list_slots, including 1-based item indices.',
}
const value = {
  type: ['number', 'string', 'boolean', 'null'],
  description: 'A JSON scalar of the same type as the slot. Pass numbers and booleans unquoted.',
}
const paging = {
  offset: { type: 'integer', minimum: 0, description: 'Zero-based starting offset.' },
  limit: {
    type: 'integer',
    minimum: 1,
    description: 'Maximum number of items or source characters to return.',
  },
}
function schema(properties, required = Object.keys(properties)) {
  return { type: 'object', properties, required, additionalProperties: false }
}
const operations = [
  [
    'list_models',
    'GET',
    '/models',
    'List built-in Lucid models and their IDs. Use lucid_open_model to switch the visible model.',
  ],
  [
    'get_model',
    'GET',
    '/model',
    'Start here. Inspect the current Lucid Goose model, editing status and revision in this browser tab.',
  ],
  [
    'get_source',
    'GET',
    '/source',
    'Read the active Lucid S-expression as data. Page by character offset. Use lucid_list_slots to locate individual values.',
    paging,
    [],
  ],
  [
    'list_slots',
    'GET',
    '/slots',
    'Find authored scalar slots, types and values. Query the XPath subset with //params/* or //translate/item[2]. Copy an exact returned path for each edit.',
    {
      xpath: {
        type: 'string',
        description: 'Absolute /scene path or descendant query using // and optional * wildcards.',
      },
      search: { type: 'string', description: 'Text to filter slots.' },
      ...paging,
    },
    [],
  ],
  [
    'get_slot',
    'GET',
    '/slot',
    'Read one scalar by exact path. Use lucid_list_slots first to resolve queries and discover paths.',
    { path },
  ],
  [
    'set_slot',
    'PUT',
    '/slot',
    'Change one scalar in the visible model and render the result. Use the latest revision and the exact path from lucid_list_slots.',
    { path, value },
  ],
  [
    'patch_slots',
    'PATCH',
    '/slots',
    'Change related scalars together in one atomic edit. Supply unique exact paths and one revision for all changes.',
    { changes: { type: 'array', minItems: 1, items: schema({ path, value }) } },
  ],
  [
    'set_source',
    'PUT',
    '/source',
    'Replace the complete active Lucid S-expression for a structural edit. Read the full source first. Use lucid_patch_slots for scalar changes.',
    {
      source: {
        type: 'string',
        minLength: 1,
        description: 'A complete Lucid (scene ...) S-expression.',
      },
    },
  ],
  ['undo', 'POST', '/undo', 'Undo the last live model edit in this tab.'],
  ['redo', 'POST', '/redo', 'Reapply the most recently undone live model edit in this tab.'],
  [
    'open_model',
    'POST',
    '/models/open',
    'Switch the visible model using a built-in ID from lucid_list_models. Check the current revision with lucid_get_model before switching.',
    {
      id: {
        type: 'string',
        minLength: 1,
        description: 'Built-in model ID. No file paths or external URLs.',
      },
    },
  ],
]

function result(data, isError = false) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data) }],
    structuredContent: data,
    ...(isError ? { isError: true } : {}),
  }
}
function failure(error) {
  const status = Number.isInteger(error?.status) ? error.status : 500
  const data = { status, error: String(error?.message || error || 'Live model operation failed') }
  if (Number.isInteger(error?.revision)) data.revision = error.revision
  if (status === 409) data.hint = 'Read lucid_get_model and the affected slots again before retrying.'
  return result(data, true)
}

function makeTool(api, signal, [id, method, route, description, fields = {}, required]) {
  const readOnlyHint = method === 'GET'
  const inputSchema = schema(readOnlyHint ? fields : { ...fields, revision }, required)
  return {
    name: 'lucid_' + id,
    description,
    inputSchema,
    // Imported scenes and user-authored field values can contain arbitrary text.
    annotations: { readOnlyHint, untrustedContentHint: true },
    async execute(input = {}) {
      if (signal.aborted)
        return result({ status: 410, error: 'Live model tools are disconnected.' }, true)
      if (
        !input ||
        typeof input !== 'object' ||
        Array.isArray(input) ||
        inputSchema.required.some((key) => !Object.hasOwn(input, key)) ||
        Object.keys(input).some((key) => !Object.hasOwn(inputSchema.properties, key)) ||
        (!readOnlyHint && (!Number.isSafeInteger(input.revision) || input.revision < 0))
      )
        return result(
          { status: 400, error: 'Check the tool arguments and include the current revision for edits.' },
          true,
        )
      try {
        return result(await api.request(method, route, input))
      } catch (error) {
        return failure(error)
      }
    },
  }
}

// Where the browser takes tools, newest WebMCP draft first (docs/webmcp-20261214.md, "API shapes"):
// - window.toolManager.registerTool({name, naturalLanguageProperties: {title, description, inputSchema,
//   outputSchema, annotations}, execute}, {signal}) — the CG draft since 2026-12-14 (webmcp #416). In that
//   draft document.modelContext is the consumer side (getTools, executeTool) and has no registerTool.
// - document.modelContext.registerTool(flat tool, {signal}) — drafts of 2026-05-27 to 2026-12-08.
// - navigator.modelContext.registerTool(tool) with unregisterTool(name) or a returned disposer — earlier drafts
//   and the MCP-B polyfill.
// - provideContext({tools}) only — the first drafts (removed 2026-03-05) and some polyfills: it replaces the
//   whole set, so every family on the page shares one list (`provided`).
// Each tool carries the flat fields and naturalLanguageProperties, so one object fits every shape.
const OUTPUT_SCHEMA = {
  type: 'object',
  description: 'MCP tool result: content [{type: "text", text: JSON}], structuredContent, isError on a refusal.',
}
export function webmcpShape(tool) {
  const nlp = {
    ...(tool.annotations?.title ? { title: tool.annotations.title } : {}),
    description: tool.description,
    inputSchema: tool.inputSchema ?? { type: 'object', properties: {} },
    outputSchema: tool.outputSchema ?? OUTPUT_SCHEMA,
    ...(tool.annotations ? { annotations: tool.annotations } : {}),
  }
  return { ...tool, outputSchema: nlp.outputSchema, naturalLanguageProperties: nlp }
}

/** The WebMCP surface of a global (window) or of an explicit context object; null when there is none. */
export function detectToolHost(g = globalThis) {
  const fn = (o, k) => typeof o?.[k] === 'function'
  const tm = g?.toolManager
  if (fn(tm, 'registerTool')) return { kind: 'window.toolManager', target: tm }
  let dmc, nmc
  try {
    dmc = g?.document?.modelContext
  } catch {}
  try {
    nmc = g?.navigator?.modelContext
  } catch {}
  if (fn(dmc, 'registerTool')) return { kind: 'document.modelContext', target: dmc }
  if (fn(nmc, 'registerTool')) return { kind: 'navigator.modelContext', target: nmc }
  if (fn(dmc, 'provideContext')) return { kind: 'document.modelContext.provideContext', target: dmc, provide: true }
  if (fn(nmc, 'provideContext')) return { kind: 'navigator.modelContext.provideContext', target: nmc, provide: true }
  return null
}
function contextHost(context) {
  if (typeof context?.registerTool === 'function') return { kind: 'context', target: context }
  if (typeof context?.provideContext === 'function') return { kind: 'context.provideContext', target: context, provide: true }
  return null
}

// provideContext hosts: one shared list for all tool families of the page.
const provided = new Map()
function provide(host) {
  host.target.provideContext({ tools: [...provided.values()] })
}

// How long to wait for a WebMCP surface that appears after the page starts (an extension, a polyfill or an
// agent's browser that injects it late). Bounded: after this, the page API window.lucidGoose.tools stays.
export const LATE_HOST_MS = 30000
const POLL_MS = 250
// unref: a poll must not keep a Node test process alive.
const later = (fn) => setTimeout(fn, POLL_MS)?.unref?.()

// registerTools is shared by the live-model tools below and the world tools (src/engine/webmcp-world.js).
// `build(signal)` returns the tool objects. `context`: undefined = find the browser's surface (and wait for a
// late one); null = none; an object = that surface (tests). Never throws; one refused tool does not remove the
// others (`error` names the refused ones).
export function registerTools(build, context, { wait = LATE_HOST_MS, global = globalThis } = {}) {
  const controller = new AbortController()
  const { signal } = controller
  const tools = []
  const removers = []
  let expected = -1
  function remove(fn) {
    // One failed legacy removal must not leave the other tools registered.
    try {
      Promise.resolve(fn()).catch(() => {})
    } catch {}
  }
  const state = {
    host: null,
    get available() {
      return !signal.aborted && expected > 0 && tools.length === expected
    },
    get tools() {
      return tools.slice()
    },
    error: null,
    dispose() {
      if (signal.aborted) return
      controller.abort()
      tools.length = 0
      removers.splice(0).forEach(remove)
    },
  }
  function note(name, error) {
    const text = (name ? name + ': ' : '') + String(error?.message || error)
    state.error = state.error ? state.error + '; ' + text : text
  }
  async function registerAll(host) {
    state.host = host.kind
    let list
    try {
      list = build(signal)
    } catch (error) {
      note(null, error)
      return false
    }
    expected = list.length
    if (host.provide) {
      for (const tool of list) provided.set(tool.name, webmcpShape(tool))
      try {
        provide(host)
      } catch (error) {
        for (const tool of list) provided.delete(tool.name)
        note(null, error)
        return false
      }
      for (const tool of list) tools.push(tool.name)
      removers.push(() => {
        for (const tool of list) if (provided.get(tool.name)?.execute === tool.execute) provided.delete(tool.name)
        provide(host)
      })
      return true
    }
    const target = host.target
    for (const tool of list) {
      let handle
      try {
        const registration = target.registerTool(webmcpShape(tool), { signal })
        handle = typeof registration?.then === 'function' ? await registration : registration
      } catch (error) {
        note(tool.name, error)
        continue
      }
      const off =
        typeof handle === 'function'
          ? handle
          : typeof handle?.unregister === 'function'
            ? () => handle.unregister()
            : typeof handle?.dispose === 'function'
              ? () => handle.dispose()
              : typeof target.unregisterTool === 'function'
                ? () => target.unregisterTool(tool.name)
                : null
      if (signal.aborted) {
        if (off) remove(off)
        return false
      }
      if (off) removers.push(off)
      tools.push(tool.name)
    }
    return tools.length > 0
  }
  function hostNow() {
    return context === undefined ? detectToolHost(global) : contextHost(context)
  }
  function start() {
    let host
    try {
      host = hostNow()
    } catch {}
    if (host) return registerAll(host)
    if (context !== undefined || !(wait > 0) || typeof setTimeout !== 'function') return Promise.resolve(false)
    // Late surface: poll, bounded. The tools stay callable through the page API meanwhile.
    return new Promise((resolve) => {
      const until = Date.now() + wait
      const tick = () => {
        if (signal.aborted) return resolve(false)
        let late
        try {
          late = hostNow()
        } catch {}
        if (late) return resolve(registerAll(late))
        if (Date.now() >= until) return resolve(false)
        later(tick)
      }
      later(tick)
    })
  }
  try {
    state.ready = Promise.resolve(start()).catch((error) => {
      note(null, error)
      return false
    })
  } catch (error) {
    note(null, error)
    state.ready = Promise.resolve(false)
  }
  // The current draft lets a page hold back tool discovery until registration settles.
  try {
    const keeper = context === undefined ? global?.toolManager ?? global?.document?.modelContext : context
    if (typeof keeper?.waitForToolsUntil === 'function') keeper.waitForToolsUntil(state.ready)
  } catch {}
  return state
}

export function installWebMCP(api, context) {
  return registerTools((signal) => operations.map((op) => makeTool(api, signal, op)), context)
}
