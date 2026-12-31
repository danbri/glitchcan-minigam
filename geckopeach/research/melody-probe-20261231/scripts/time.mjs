// How long does the small language model take in WebAssembly, one thread, as in a browser page?   node time.mjs <folder with ort.wasm.min.mjs and its wasm> <model.onnx>
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const [dir, model] = process.argv.slice(2)
const ort = await import(pathToFileURL(dir + '/ort.wasm.min.mjs').href)
ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = pathToFileURL(dir + '/').href
ort.env.wasm.wasmBinary = readFileSync(dir + '/ort-wasm-simd-threaded.wasm')
let t = performance.now()
const s = await ort.InferenceSession.create(new Uint8Array(readFileSync(model)), { executionProviders: ['wasm'] })
console.log('start of the model', Math.round(performance.now() - t), 'ms', s.inputNames)
for (const n of [10, 25, 60, 128]) {
  const T = (f) => new ort.Tensor('int64', BigInt64Array.from({ length: n }, (_, i) => BigInt(f(i))), [1, n])
  const feed = Object.fromEntries(s.inputNames.map((k) => [k, T(k === 'input_ids' ? (i) => 2000 + i * 7 : k === 'attention_mask' ? () => 1 : () => 0)]))
  const L = []
  for (let k = 0; k < 12; k++) { t = performance.now(); await s.run(feed); L.push(performance.now() - t) }
  console.log(n, 'pieces of words: first', L[0].toFixed(0), 'ms, then', L.sort((a, b) => a - b)[6].toFixed(0), 'ms')
}
