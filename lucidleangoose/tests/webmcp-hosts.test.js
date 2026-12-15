// WebMCP registration across the API shapes of the drafts, late arrival, and independence from the renderer.
// docs/webmcp-20261214.md ("API shapes"), docs/webgl2-fallback-20261215.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { registerTools, detectToolHost, installWebMCP } from '../src/webmcp.js'
import { installWorldTools } from '../src/engine/webmcp-world.js'
import { fieldStage } from '../src/engine/field-gpu.js'
import { createRendererStatus, startStage } from '../src/engine/renderer-choice.js'

const tool = (name) => ({
  name,
  description: 'Tool ' + name,
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true },
  execute: async () => ({ content: [{ type: 'text', text: '{}' }], structuredContent: {} }),
})
const two = () => [tool('a_one'), tool('a_two')]

// The CG draft since 2026-12-14: window.toolManager registers; document.modelContext only reads.
function currentDraft() {
  const tools = new Map()
  const waits = []
  return {
    tools,
    waits,
    toolManager: {
      async registerTool(t, { signal } = {}) {
        if (tools.has(t.name)) throw new DOMException('duplicate', 'InvalidStateError')
        if (!t.naturalLanguageProperties?.description) throw new DOMException('no description', 'InvalidStateError')
        if (!t.naturalLanguageProperties.outputSchema) throw new TypeError('outputSchema is required')
        tools.set(t.name, t)
        signal?.addEventListener('abort', () => tools.delete(t.name), { once: true })
      },
      waitForToolsUntil(p) {
        waits.push(p)
      },
    },
    modelContext: {
      async getTools() {
        return [...tools.values()].map((t) => ({ name: t.name, description: t.naturalLanguageProperties.description }))
      },
      async executeTool(t, input) {
        return JSON.stringify(await tools.get(t.name).execute(input, { signal: new AbortController().signal }))
      },
    },
  }
}

test('Case (1) of the owner\'s report: no WebGPU adapter and the current WebMCP draft; both tool families register and list', async () => {
  const draft = currentDraft()
  const saved = { toolManager: globalThis.toolManager, document: globalThis.document, location: globalThis.location }
  const gpu = Object.getOwnPropertyDescriptor(navigator, 'gpu')
  globalThis.toolManager = draft.toolManager
  globalThis.document = { modelContext: draft.modelContext }
  globalThis.location = { search: '', hash: '#lucid/ablation/whale-parametric-v3?fit' }
  Object.defineProperty(navigator, 'gpu', {
    configurable: true,
    value: { requestAdapter: async () => null, getPreferredCanvasFormat: () => 'bgra8unorm' },
  })
  try {
    // The renderer: the real WebGPU stage start fails (no adapter); the WebGL2 stage (a stub in Node) takes over.
    const status = createRendererStatus()
    const stage = await startStage({
      status,
      log: null,
      webgpu: () => fieldStage({}, () => {}),
      webgl2: async () => ({ kind: 'webgl2', adapter: 'WebGL2 · stub', missing: ['WGSL passes'] }),
    })
    assert.equal(stage.kind, 'webgl2')
    assert.equal(status.state.active, 'webgl2')
    assert.match(status.state.reason, /No WebGPU adapter available/)
    // The agent surface, as main.js and live-session.js install it (context: found in the browser).
    const world = installWorldTools({
      player: null,
      worlds: [{ id: 'london', name: 'Docklands', place: 'London' }],
      current: () => null,
      navigate() {},
      renderer: () => status.snapshot(),
    })
    const lucid = installWebMCP({ request: async () => ({}) })
    assert.equal(await world.webmcp.ready, true)
    assert.equal(await lucid.ready, true)
    assert.equal(world.webmcp.host, 'window.toolManager')
    const listed = (await draft.modelContext.getTools()).map((t) => t.name)
    assert.ok(listed.includes('list_worlds') && listed.includes('get_view'), 'world tools listed')
    assert.equal(listed.filter((n) => n.startsWith('lucid_')).length, 11, 'lucid_* tools listed')
    assert.equal(draft.waits.length, 2, 'waitForToolsUntil called by both families')
    const worlds = JSON.parse(await draft.modelContext.executeTool({ name: 'list_worlds' }, {}))
    assert.equal(worlds.structuredContent.renderer.active, 'webgl2')
    const view = JSON.parse(await draft.modelContext.executeTool({ name: 'get_view' }, {}))
    assert.equal(view.structuredContent.renderer.active, 'webgl2')
    assert.match(view.structuredContent.renderer.reason, /adapter/)
    world.webmcp.dispose()
    lucid.dispose()
    assert.equal((await draft.modelContext.getTools()).length, 0)
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
    if (gpu) Object.defineProperty(navigator, 'gpu', gpu)
    else delete navigator.gpu
  }
})

test('API shapes: toolManager first, then document.modelContext, navigator.modelContext, provideContext', async () => {
  const fn = async () => {}
  assert.equal(detectToolHost({ toolManager: { registerTool: fn }, document: { modelContext: { registerTool: fn } } }).kind, 'window.toolManager')
  assert.equal(detectToolHost({ document: { modelContext: { getTools: fn } }, navigator: { modelContext: { registerTool: fn } } }).kind, 'navigator.modelContext')
  assert.equal(detectToolHost({ document: { modelContext: { registerTool: fn } } }).kind, 'document.modelContext')
  assert.equal(detectToolHost({ navigator: { modelContext: { provideContext: fn } } }).kind, 'navigator.modelContext.provideContext')
  assert.equal(detectToolHost({ navigator: {} }), null)
  assert.equal(detectToolHost({ get document() { throw Error('no') } }), null)

  // December 2026 draft: flat tool on document.modelContext, AbortSignal removal.
  const flat = new Map()
  const g1 = {
    document: {
      modelContext: {
        async registerTool(t, { signal }) {
          flat.set(t.name, t)
          signal.addEventListener('abort', () => flat.delete(t.name))
        },
      },
    },
  }
  const r1 = registerTools(two, undefined, { global: g1 })
  assert.equal(await r1.ready, true)
  assert.equal(r1.host, 'document.modelContext')
  assert.equal(flat.get('a_one').description, 'Tool a_one')
  assert.equal(flat.get('a_one').naturalLanguageProperties.inputSchema.type, 'object')
  r1.dispose()
  assert.equal(flat.size, 0)

  // Early drafts and the MCP-B polyfill: synchronous registerTool, unregisterTool(name).
  const legacy = new Map()
  const g2 = {
    navigator: {
      modelContext: {
        registerTool(t) {
          legacy.set(t.name, t)
        },
        unregisterTool(name) {
          legacy.delete(name)
        },
      },
    },
  }
  const r2 = registerTools(two, undefined, { global: g2 })
  assert.equal(r2.available, true, 'synchronous registration is complete at once')
  r2.dispose()
  assert.equal(legacy.size, 0)

  // provideContext only: every family on the page shares one list; disposing one keeps the other's.
  const calls = []
  const g3 = { navigator: { modelContext: { provideContext: ({ tools }) => calls.push(tools.map((t) => t.name)) } } }
  const fa = registerTools(two, undefined, { global: g3 })
  const fb = registerTools(() => [tool('b_one')], undefined, { global: g3 })
  assert.equal(await fa.ready, true)
  assert.equal(await fb.ready, true)
  assert.deepEqual(calls.at(-1), ['a_one', 'a_two', 'b_one'])
  fa.dispose()
  assert.deepEqual(calls.at(-1), ['b_one'])
  fb.dispose()
  assert.deepEqual(calls.at(-1), [])
})

test('A late WebMCP surface is found (bounded wait); none at all ends quietly; nothing throws into the page', async () => {
  // The polls are unref'd timers (they must not hold a Node process); hold this test open meanwhile.
  const hold = setInterval(() => {}, 100)
  const g = {}
  const r = registerTools(two, undefined, { global: g, wait: 5000 })
  const arrive = setTimeout(() => {
    g.navigator = { modelContext: { registerTool() {} } }
  }, 600)
  assert.equal(await r.ready, true)
  clearTimeout(arrive)
  assert.equal(r.host, 'navigator.modelContext')
  assert.deepEqual(r.tools, ['a_one', 'a_two'])

  const none = registerTools(two, undefined, { global: {}, wait: 700 })
  assert.equal(await none.ready, false)
  clearInterval(hold)
  assert.equal(none.host, null)
  assert.equal(none.error, null)

  const throwing = registerTools(two, { registerTool() { throw Error('policy says no') } })
  assert.equal(await throwing.ready, false)
  assert.match(throwing.error, /a_one: policy says no/)
  const badBuild = registerTools(() => {
    throw Error('build failed')
  }, { registerTool() {} })
  assert.equal(await badBuild.ready, false)
  assert.match(badBuild.error, /build failed/)
})
