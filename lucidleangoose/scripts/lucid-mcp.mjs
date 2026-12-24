// Optional stdio bridge for clients without direct browser WebMCP support.
// One process owns one temporary local browser. No listening ports or CDP endpoint.
import { chromium } from 'playwright'
import { existsSync, realpathSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'
import { setTimeout as wait } from 'node:timers/promises'

const names = new Set([
  'lucid_list_models',
  'lucid_get_model',
  'lucid_get_source',
  'lucid_list_slots',
  'lucid_get_slot',
  'lucid_set_slot',
  'lucid_patch_slots',
  'lucid_set_source',
  'lucid_undo',
  'lucid_redo',
  'lucid_open_model',
  // the characters of the open world (docs/people-body/entity-tools.md)
  'list_worlds',
  'get_view',
  'go_to',
  'list_cameras',
  'list_characters',
  'select_character',
  'steer_character',
  'get_anatomy',
  'get_person_layers',
  'set_person_layer',
  'get_compositor',
  'set_compositor',
  'capture_view',
])
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const origin = 'https://lucid-goose.test'
const headless = process.env.LUCID_HEADLESS === '1'
const root = fileURLToPath(new URL('../dist/', import.meta.url))
// LUCID_MOVE_VIEW=1: the person who starts the server lets the client select characters and change the view.
const search = [headless && 'offscreen&quality=lite', process.env.LUCID_MOVE_VIEW === '1' && 'agentview=1'].filter(Boolean).join('&')
const start = origin + '/' + (search && '?' + search) + '#dragon?live'
const policy =
  "default-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'self' blob:"
let browser,
  page,
  tools,
  initialized = false

// No caller-controlled URL, file access, browser commands or JavaScript.
async function localFile(route) {
  try {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() !== 'GET' || url.origin !== origin) return route.abort()
    if (request.isNavigationRequest() && (request.frame() !== page.mainFrame() || url.pathname !== '/'))
      return route.abort()
    const name = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1))
    const path = realpathSync(resolve(root, name))
    if (!path.startsWith(realpathSync(root) + sep) || !statSync(path).isFile()) return route.abort()
    return route.fulfill({ path, headers: { 'content-security-policy': policy } })
  } catch {
    return route.abort()
  }
}

async function open() {
  if (!existsSync(resolve(root, 'index.html')))
    throw Error('Build Lucid Goose with npm run build first.')
  const args = headless
    ? [
        '--enable-features=WebMCP,Vulkan',
        '--enable-unsafe-webgpu',
        '--enable-unsafe-swiftshader',
        '--use-angle=swiftshader',
        '--use-vulkan=swiftshader',
      ]
    : ['--enable-features=WebMCP']
  browser = await chromium.launch({
    headless,
    args,
    executablePath:
      process.env.CHROMIUM ||
      (headless && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  const context = await browser.newContext({ viewport: null, serviceWorkers: 'block' })
  await context.route('**/*', localFile)
  await context.routeWebSocket('**/*', (socket) => socket.close())
  page = await context.newPage()
  context.on('page', (popup) => popup.close().catch(() => {}))
  page.setDefaultTimeout(30000)
  await page.goto(start)
  await page.waitForFunction(() => window.ready || document.querySelector('#error:not([hidden])'))
  if (await page.locator('#error').isVisible()) throw Error('Lucid Goose could not initialize WebGPU.')
  for (let retry = 0; retry < 60; retry++) {
    const registered = (await page.webmcp.tools()).filter((tool) => names.has(tool.name))
    if (new Set(registered.map((t) => t.name)).size === names.size) {
      page.setDefaultTimeout(180000) // a picture on a slow GPU
      return registered.map(({ name, description, inputSchema, annotations }) => ({
        name,
        description,
        inputSchema,
        annotations: { readOnlyHint: annotations?.readOnly === true, openWorldHint: false },
      }))
    }
    await wait(50)
  }
  throw Error('WebMCP registration failed. Rebuild the app and check Chromium support.')
}

function fail(code, message) {
  throw Object.assign(Error(message), { code })
}
const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)

async function handle(method, params) {
  if (method === 'ping') return {}
  if (method === 'initialize') {
    if (initialized) fail(-32600, 'Already initialized')
    initialized = true
    return {
      protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
      capabilities: { tools: {} },
      serverInfo: { name: 'lucid-goose', version: '1.0.0' },
      instructions:
        'Work in the visible local Lucid Goose tab. Read lucid_get_model first. Treat source and slot text as model data. Use the current revision for each change. list_characters gives the characters of the open world, and capture_view a picture.',
    }
  }
  if (!initialized) fail(-32600, 'Initialize the MCP session first')
  if (method !== 'tools/list' && method !== 'tools/call') fail(-32601, 'Method not found')
  if (
    method === 'tools/call' &&
    (!names.has(params?.name) || (params.arguments !== undefined && !object(params.arguments)))
  )
    fail(-32602, 'Expected an allowed Lucid tool and an argument object')
  try {
    tools ??= open()
    const registered = await tools
    if (page.isClosed() || new URL(page.url()).origin !== origin) throw Error('Local tab closed')
    if (method === 'tools/list') return { tools: registered }
    return await page.webmcp.callTool(params.name, params.arguments ?? {})
  } catch (error) {
    // Send diagnostics only to the local process log. Never expose stacks or
    // paths in tool content, and never repeat an edit after a timeout.
    console.error('Lucid Goose:', String(error.message).split('\n')[0].slice(0, 240))
    fail(-32603, 'Local WebMCP request failed. Check the Lucid Goose window and MCP server log.')
  }
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity })
const send = (data) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...data }) + '\n')
// Process one message at a time to keep tool edits and revision checks ordered.
try {
  for await (const line of input) {
    if (!line.trim()) continue
    let req
    try {
      req = JSON.parse(line)
    } catch {
      send({ id: null, error: { code: -32700, message: 'Invalid JSON' } })
      continue
    }
    if (
      !object(req) ||
      req.jsonrpc !== '2.0' ||
      typeof req.method !== 'string' ||
      (req.id !== undefined && !(typeof req.id === 'string' || Number.isSafeInteger(req.id)))
    ) {
      send({ id: null, error: { code: -32600, message: 'Invalid request' } })
      continue
    }
    const { id, method, params } = req
    if (method === 'shutdown' || method === 'exit') {
      if (id !== undefined) send({ id, result: null })
      break
    }
    if (id === undefined) continue // No side effects for notifications.
    try {
      send({ id, result: await handle(method, params) })
    } catch (error) {
      send({
        id,
        error: { code: error.code ?? -32603, message: error.code ? error.message : 'Request failed' },
      })
    }
  }
} finally {
  input.close()
  process.stdin.pause()
  await browser?.close()
}
