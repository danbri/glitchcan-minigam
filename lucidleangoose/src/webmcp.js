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

// Newer browsers expose document.modelContext with async registration and
// AbortSignal removal. Earlier implementations may register synchronously on
// navigator.modelContext and provide unregisterTool or a returned disposer.
// registerTools is shared by the live-model tools below and the world tools
// (src/engine/webmcp-world.js). `build(signal)` returns the tool objects.
export function registerTools(build, context) {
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
    get available() {
      return !signal.aborted && tools.length === expected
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
  async function start() {
    try {
      if (context === undefined)
        context = globalThis.document?.modelContext ?? globalThis.navigator?.modelContext
      if (typeof context?.registerTool !== 'function') return false
      const list = build(signal)
      expected = list.length
      for (const tool of list) {
        const registration = context.registerTool(tool, { signal })
        const handle = typeof registration?.then === 'function' ? await registration : registration
        const off =
          typeof handle === 'function'
            ? handle
            : typeof handle?.unregister === 'function'
              ? () => handle.unregister()
              : typeof handle?.dispose === 'function'
                ? () => handle.dispose()
                : typeof context.unregisterTool === 'function'
                  ? () => context.unregisterTool(tool.name)
                  : null
        if (signal.aborted) {
          if (off) remove(off)
          return false
        }
        if (off) removers.push(off)
        tools.push(tool.name)
      }
      return true
    } catch (error) {
      state.error = String(error?.message || error)
      state.dispose()
      return false
    }
  }
  state.ready = start()
  return state
}

export function installWebMCP(api, context) {
  return registerTools((signal) => operations.map((op) => makeTool(api, signal, op)), context)
}
