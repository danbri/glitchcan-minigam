// Exercise stdin/stdout, native Chromium WebMCP and the visible model's revision
// stream. Uses only local dist assets. Run after npm run build.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'

const child = spawn(process.execPath, [fileURLToPath(new URL('./lucid-mcp.mjs', import.meta.url))], {
  env: { ...process.env, LUCID_HEADLESS: '1' },
  stdio: ['pipe', 'pipe', 'inherit'],
})
const closed = once(child, 'close')
const replies = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
const timeout = setTimeout(() => child.kill(), 120000)
let seq = 0
function send(msg) {
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n')
}
async function rpc(method, params = {}, errorCode) {
  const id = ++seq
  send({ id, method, params })
  const { done, value } = await replies.next()
  assert.equal(done, false, 'Server stopped before replying')
  const data = JSON.parse(value)
  assert.equal(data.jsonrpc, '2.0')
  assert.equal(data.id, id)
  assert.equal(data.error?.code, errorCode, JSON.stringify(data.error))
  return data.result
}
async function call(name, args = {}, status) {
  const reply = await rpc('tools/call', { name, arguments: args })
  const data = JSON.parse(reply.content[0].text)
  assert.equal(!!reply.isError, status !== undefined, JSON.stringify(data).slice(0, 220))
  if (status !== undefined) assert.equal(data.status, status)
  return data
}

try {
  await rpc('tools/list', {}, -32600)
  const hello = await rpc('initialize', {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'test', version: '1' },
  })
  assert.ok(hello.capabilities.tools)
  send({ method: 'notifications/initialized' })
  await rpc('tools/call', { name: 'eval', arguments: {} }, -32602)
  await rpc('resources/read', { uri: 'file:///index' }, -32601)
  const { tools } = await rpc('tools/list')
  assert.equal(tools.length, 11)
  for (const tool of tools) {
    assert.ok(tool.name.startsWith('lucid_'))
    assert.equal(tool.inputSchema.type, 'object')
  }
  const { revision, editable } = await call('lucid_get_model')
  assert.equal(editable, true)
  const path = '/scene/params/wings/value'
  const find = async () => (await call('lucid_list_slots', { xpath: path })).slots[0].value
  const original = await find()
  const value = original === 0.8 ? 0.9 : 0.8
  const edit = await call('lucid_set_slot', { path, value, revision })
  assert.ok(edit.revision > revision)
  assert.equal(await find(), value)
  await call('lucid_set_slot', { path, value: original, revision }, 409)
  assert.equal(await find(), value)
  const undo = await call('lucid_undo', { revision: edit.revision })
  assert.equal(await find(), original)
  await call('lucid_redo', { revision: undo.revision })
  assert.equal(await find(), value)
  await rpc('shutdown')
  console.log(
    'Lucid Goose stdio → native WebMCP passed. 11 tools, edit, conflict, undo, redo and method restrictions.',
  )
} finally {
  child.stdin.end()
  const [code] = await closed
  clearTimeout(timeout)
  assert.equal(code, 0)
}
