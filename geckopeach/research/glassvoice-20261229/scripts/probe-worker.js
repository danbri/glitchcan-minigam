// Runs the unchanged playground-worker.js of Glassvoice, but writes down each call into its two WebAssembly modules.
// Only for the proof of the sound path (glass.mjs probe=1). Times are measured without it.
const log = { calls: {}, sim: [], imports: {} }
const real = WebAssembly.instantiate
WebAssembly.instantiate = async (bytes, imports) => {
  const module = await WebAssembly.compile(bytes)
  const got = { module, instance: await real(module, imports) }
  const from = got.instance.exports
  const kind = from.render && from.schema ? 'live-sim' : 'chimera-nn'
  log.imports[kind] = WebAssembly.Module.imports(module).length
  log[kind + '-memory'] = () => from.memory.buffer.byteLength
  const exports = {}
  for (const [name, f] of Object.entries(from)) {
    exports[name] = typeof f !== 'function' ? f : (...a) => {
      const key = kind + '.' + name
      log.calls[key] = (log.calls[key] || 0) + 1
      const r = f(...a)
      if (key === 'live-sim.render') log.sim.push(new Float32Array(from.memory.buffer, r, a[0]).slice())
      return r
    }
  }
  return { module, instance: { exports } }
}
const post = self.postMessage.bind(self)
self.postMessage = (m, t) => {
  if (m.type === 'result') {
    m.probe = { calls: log.calls, sim: log.sim, imports: log.imports,
      memory: Object.fromEntries(Object.keys(log).filter((k) => k.endsWith('-memory')).map((k) => [k, log[k]()])) }
    log.calls = {}
    log.sim = []
  }
  post(m, t)
}
importScripts('playground-worker.js?v=25')
