import test from 'node:test'
import assert from 'node:assert/strict'
import { installWebMCP } from '../src/webmcp.js'

const path = '/scene/root/params/r'
const cases = [
  ['list_models', 'GET', '/models', {}],
  ['get_model', 'GET', '/model', {}],
  ['get_source', 'GET', '/source', { offset: 124, limit: 512 }],
  ['list_slots', 'GET', '/slots', { xpath: '//params/*', search: 'radius', offset: 5, limit: 100 }],
  ['get_slot', 'GET', '/slot', { path }],
  ['set_slot', 'PUT', '/slot', { path, value: 0.75, revision: 8 }],
  [
    'patch_slots',
    'PATCH',
    '/slots',
    {
      changes: [
        { path, value: 1 },
        { path: '/scene/title', value: 'Edit' },
      ],
      revision: 9,
    },
  ],
  ['set_source', 'PUT', '/source', { source: '(scene (root (sphere :r 0.5)))', revision: 10 }],
  ['undo', 'POST', '/undo', { revision: 11 }],
  ['redo', 'POST', '/redo', { revision: 12 }],
  ['open_model', 'POST', '/models/open', { id: 'dragon', revision: 13 }],
]

function content(response) {
  const [part] = response.content
  assert.equal(part.type, 'text')
  assert.deepEqual(JSON.parse(part.text), response.structuredContent)
  return response.structuredContent
}

test('WebMCP exposes the full typed model API with an exact method and route per tool', async () => {
  const registry = new Map()
  const context = {
    async registerTool(tool, { signal }) {
      assert.ok(!registry.has(tool.name))
      registry.set(tool.name, tool)
      signal.addEventListener('abort', () => registry.delete(tool.name), { once: true })
    },
  }
  const bridge = installWebMCP(
    { request: async (method, route, args) => ({ method, route, args }) },
    context,
  )
  assert.equal(bridge.available, false)
  assert.equal(await bridge.ready, true)
  assert.equal(bridge.available, true)
  assert.equal(bridge.tools.length, cases.length)
  assert.deepEqual(bridge.tools, [...registry.keys()])
  for (const [key, method, route, args] of cases) {
    const tool = registry.get('lucid_' + key)
    const { inputSchema, annotations } = tool
    assert.equal(inputSchema.type, 'object')
    assert.equal(inputSchema.additionalProperties, false)
    assert.equal(annotations.readOnlyHint, method === 'GET')
    assert.equal(annotations.untrustedContentHint, true)
    assert.equal(inputSchema.required.includes('revision'), method !== 'GET')
    const response = await tool.execute(args)
    assert.ok(!response.isError)
    assert.deepEqual(content(response), { method, route, args })
  }
  const set = registry.get('lucid_set_slot')
  const change = registry.get('lucid_patch_slots').inputSchema.properties.changes.items
  assert.deepEqual(change.required, ['path', 'value'])
  assert.equal(change.additionalProperties, false)
  assert.deepEqual(change.properties.value.type, ['number', 'string', 'boolean', 'null'])
  bridge.dispose()
  assert.equal(registry.size, 0)
  assert.equal(bridge.available, false)
  assert.equal(content(await set.execute({ path, value: 1, revision: 5 })).status, 410)
})

test('Invalid signatures cannot invoke the application or override a tool route', async () => {
  let writes = 0
  const context = {
    registerTool(tool) {
      if (tool.name === 'lucid_set_slot') this.edit = tool.execute
    },
  }
  const bridge = installWebMCP(
    {
      request() {
        writes++
        return {}
      },
    },
    context,
  )
  assert.ok(bridge.available)
  for (const args of [
    { path, value: 1 },
    { path, revision: 6 },
    { value: 1, revision: 6 },
    null,
    [],
    { path, value: 1, revision: -1 },
    { path, value: 1, revision: 2.5 },
    { path, value: 1, revision: '6' },
    { path, value: 1, revision: 6, method: 'POST' },
    { path, value: 1, revision: 6, route: '/models/open' },
    Object.create({ path, value: 1, revision: 6 }),
  ]) {
    const response = await context.edit(args)
    assert.equal(response.isError, true)
    assert.equal(content(response).status, 400)
  }
  assert.equal(writes, 0)
  bridge.dispose()
})

test('A stale revision returns structured recovery details without retrying or exposing a stack', async () => {
  let attempts = 0
  const context = {
    registerTool(tool) {
      if (tool.name === 'lucid_undo') this.undo = tool.execute
    },
  }
  const bridge = installWebMCP(
    {
      async request() {
        attempts++
        throw Object.assign(Error('Stale revision'), { status: 409, revision: 34 })
      },
    },
    context,
  )
  const response = await context.undo({ revision: 33 })
  assert.equal(response.isError, true)
  const { hint, ...data } = content(response)
  assert.match(hint, /lucid_get_model/)
  assert.deepEqual(data, { status: 409, error: 'Stale revision', revision: 34 })
  assert.equal(attempts, 1)
  bridge.dispose()
})

test('Missing support and denied registration are safe: one refused tool leaves the others, dispose removes only owned tools', async () => {
  for (const context of [null, {}]) {
    const bridge = installWebMCP({}, context)
    assert.equal(await bridge.ready, false)
    assert.equal(bridge.available, false)
    assert.deepEqual(bridge.tools, [])
    bridge.dispose()
  }
  const names = new Set(['lucid_get_source'])
  const bridge = installWebMCP(
    {},
    {
      async registerTool({ name }) {
        if (names.has(name)) throw Error('Tool already registered')
        names.add(name)
      },
      unregisterTool(name) {
        names.delete(name)
      },
    },
  )
  assert.equal(await bridge.ready, true)
  assert.equal(bridge.available, false)
  assert.match(bridge.error, /lucid_get_source: Tool already registered/)
  assert.equal(bridge.tools.length, cases.length - 1)
  assert.ok(!bridge.tools.includes('lucid_get_source'))
  bridge.dispose()
  assert.deepEqual([...names], ['lucid_get_source'])
})

test('Disposal while registration is pending removes the late handle exactly once', async () => {
  const pending = Promise.withResolvers()
  let started = 0,
    removed = 0
  const bridge = installWebMCP(
    {},
    {
      registerTool() {
        started++
        return pending.promise
      },
    },
  )
  bridge.dispose()
  pending.resolve({
    unregister() {
      removed++
    },
  })
  assert.equal(await bridge.ready, false)
  bridge.dispose()
  assert.equal(started, 1)
  assert.equal(removed, 1)
  assert.deepEqual(bridge.tools, [])
})
