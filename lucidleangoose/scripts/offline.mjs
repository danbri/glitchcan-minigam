// npm run build && node scripts/offline.mjs [output.html]
// Pack the Vite production bundle for local file:// use, including its data and fonts.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import appConfig from '../vite.config.js'
import { films, thumbnail } from './picture-house/programme.mjs'

const dist = new URL('../dist/', import.meta.url)
const read = (name) => readFileSync(new URL(name, dist))
const dataURL = (bytes, mime) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64')
const uri = (name, mime) => dataURL(read(name), mime)
const output = process.argv[2] || fileURLToPath(new URL('../../Lucid-Goose.html', import.meta.url))
let html = read('index.html').toString()
const resources = {
  'titan/expedition.js': 'text/javascript',
  'titan/voyager.glb': 'model/gltf-binary',
  'mobile.json': 'application/json',
  'lucid/chunky.json': 'application/json',
  'london/landmarks.geojson': 'application/geo+json',
  'london/rgb2008.jpg': 'image/jpeg',
  'london/context.json': 'application/json',
  'london/map.json': 'application/json',
  'london/night-use.json': 'application/json',
  // The globe needs its local index before it can open even a single placed
  // scene. The remote city tiles and the screening room still load online.
  'moglob/cells.json': 'application/json',
  'moglob/greens.json': 'application/json',
  'terrain/geoid-egm96-1deg.bin': 'application/octet-stream',
  'terrain/world-relief-1024x512.bin': 'application/octet-stream',
  'london/credits.txt': 'text/plain;charset=utf-8',
  'third-party.txt': 'text/plain;charset=utf-8',
}
function include(folder, types) {
  for (const name of readdirSync(new URL(folder, dist), { recursive: true }).sort()) {
    const type = types[name.split('.').pop()]
    if (type) resources[folder + name.replaceAll('\\', '/')] = type
  }
}
include('wildlife/audio/', { mp3: 'audio/mpeg' })
include('views/', { webp: 'image/webp' })
include('titan/audio/', { mp3: 'audio/mpeg' })
include('titan/story/', { json: 'application/json' })
include('magpie/', {
  splat: 'application/octet-stream',
  bin: 'application/octet-stream',
  glb: 'model/gltf-binary',
})
if (existsSync(new URL('london/splats/', dist)))
  include('london/splats/', { bin: 'application/octet-stream', json: 'application/json' })

const toc = JSON.parse(read('lucid/scenes/toc.json'))
resources['lucid/scenes/toc.json'] = 'application/json'
for (const { scenes } of toc.categories)
  for (const { path } of scenes) {
    resources['lucid/scenes/' + path] = 'application/json'
    resources['lucid/previews/' + path.replace('/', '-').replace('.json', '.webp')] = 'image/webp'
  }

// Imports from the city and studio are absolute file URLs. Relative imports
// inside a data: module have no base, so give these edges bare names instead.
// The map must precede the app's first module, even when the city loads later.
const moduleDir = 'magpie/splatweb/lib/'
const imports = { './titan/ink/ink.js': uri('titan/ink/ink.js', 'text/javascript') }
const dependencies = new Set()
const fetchPrelude = 'const fetch = window.meridianFetch;\n'
for (const name of readdirSync(new URL(moduleDir, dist))
  .filter((n) => n.endsWith('.js'))
  .sort()) {
  const code = read(moduleDir + name)
    .toString()
    .replace(/\bfrom\s+['"]\.\/([\w.-]+\.js)['"]/g, (_, child) => {
      dependencies.add(child)
      return "from '@magpie/" + child + "'"
    })
  imports['./' + moduleDir + name] = dataURL(fetchPrelude + code, 'text/javascript')
}
for (const name of dependencies) {
  const url = imports['./' + moduleDir + name]
  if (!url) throw Error('Missing Magpie module ' + name)
  imports['@magpie/' + name] = url
}
const importMap = '<script type="importmap">' + JSON.stringify({ imports }) + '</script>'

// Keep the original filename for headSpeaker and envelope lookup. Only the
// audio element needs an embedded URL. Optional reading opens the hosted copy.
function expedition(source) {
  const site = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/titan/'
  const city = source
    .replace(/a\.src\s*=\s*(GUIDE_AUDIO[^;]+);/, 'a.src = window.meridianResource($1);')
    .replace(/S\.el\.src\s*=\s*it\.url;/, 'S.el.src = window.meridianResource(it.url);')
    .replace(/headSay\(\s*S\.el\.src,/, 'headSay(it.url,')
    .replace(/\.\/titan\/(novel|feed|bible)\//g, site + '$1/')
    .replace('open("../bible/"', 'open("' + site + 'bible/index.html"')
  for (const expected of ['meridianResource(it.url)', 'meridianResource(GUIDE_AUDIO', 'headSay(it.url,'])
    if (!city.includes(expected)) throw Error('Update offline Titan audio mapping for ' + expected)
  return fetchPrelude + city
}
const notices = [
  'third-party.txt',
  'ICT-FaceKit-LICENSE.txt',
  'titan/CREDITS.md',
  'magpie/CREDITS.txt',
  'magpie/splatweb/third_party/ATTRIBUTION.md',
  'magpie/splatweb/third_party/Apache-2.0.txt',
]

// Base85 uses five characters per four bytes. Keep the alphabet safe for
// JSON in an inline script by excluding double quotes, backslashes and '<'.
// Store the original byte count to trim the last zero-padded word.
const alphabet85 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-./:;=?@[]^_~'
function decode85(text, size) {
  const digits = new Uint8Array(128)
  for (let i = 0; i < alphabet85.length; i++) digits[alphabet85.charCodeAt(i)] = i
  const words = new DataView(new ArrayBuffer((text.length / 5) * 4))
  for (let i = 0, offset = 0; i < text.length; i += 5, offset += 4) {
    let word = 0
    for (let j = 0; j < 5; j++) word = word * 85 + digits[text.charCodeAt(i + j)]
    words.setUint32(offset, word)
  }
  return new Uint8Array(words.buffer, 0, size)
}
function pack(bytes) {
  const padded = Buffer.alloc(Math.ceil(bytes.length / 4) * 4)
  bytes.copy(padded)
  const encoded = Buffer.alloc((padded.length / 4) * 5)
  for (let i = 0, offset = 0; i < padded.length; i += 4, offset += 5) {
    let word = padded.readUInt32BE(i)
    for (let j = 4; j >= 0; j--) {
      encoded[offset + j] = alphabet85.charCodeAt(word % 85)
      word = Math.floor(word / 85)
    }
  }
  const text = encoded.toString('ascii')
  if (!bytes.equals(decode85(text, bytes.length))) throw Error('Offline base85 round trip failed')
  return [text, bytes.length]
}

const assets = Object.entries(resources).map(([name, mime]) => {
  let bytes = read(name)
  if (name === 'titan/expedition.js') bytes = Buffer.from(expedition(bytes.toString()))
  if (name === 'third-party.txt')
    bytes = Buffer.from(notices.map((file) => read(file).toString()).join('\n\n'))
  // The scene library contains many small but highly repetitive text files.
  if (/\.(js|mjs|json|geojson|glb|txt|splat)$/.test(name) || name.startsWith('terrain/')) {
    const gzip = gzipSync(bytes, { level: 9 })
    if (gzip.length < bytes.length * 0.9) return [name, mime, ...pack(gzip), true]
  }
  return [name, mime, ...pack(bytes)]
})
for (const film of films) {
  const name = 'docs/studies/picture-house/' + thumbnail(film)
  assets.push([name, 'image/webp', ...pack(readFileSync(new URL('../' + name, import.meta.url)))])
}
const jsTag = /<script type="module"[^>]* src="([^"]+)"><\/script>/
const cssTag = /<link rel="stylesheet"[^>]* href="([^"]+)">/
const css = read(html.match(cssTag)[1])
  .toString()
  .replace(
    /url\(\.\/([\w-]+\.woff2)\)/g,
    (_, font) => 'url(' + uri('assets/' + font, 'font/woff2') + ')',
  )
// Keep normal web builds split. For the standalone document Rollup
// resolves lazy room, audio and benchmark imports (including imports
// back to the entry) in one module. No second dist tree is written.
const { output: bundle } = await build({
  root: fileURLToPath(new URL('../', import.meta.url)),
  logLevel: 'error',
  experimental: {
    // A worklet imported as a URL would resolve against the entry's blob:
    // URL and stop even unrelated worlds at load time. Embed the script
    // from the web build, keeping the usual mappings for larger assets.
    renderBuiltUrl(file, context) {
      if (context.type === 'asset' && context.hostType === 'js' && file.endsWith('.js'))
        return { runtime: JSON.stringify(uri(file, 'text/javascript')) }
      return appConfig.experimental.renderBuiltUrl(file, context)
    },
  },
  build: {
    write: false, copyPublicDir: false, modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const chunks = bundle.filter(file => file.type === 'chunk')
if (chunks.length !== 1 || !chunks[0].isEntry || chunks[0].imports.length || chunks[0].dynamicImports.length)
  throw Error('Offline JavaScript must be one self-contained module')
// Keep the complete app under the release cap. Its deferred imports are
// already inlined above, so the module can run from a local Blob URL.
// Reuse the same gzip support as for the city, maps and equipment.
const compressedJS = pack(gzipSync(fetchPrelude + chunks[0].code, { level: 9 }))
const boot = `
const url = await unpackURL('text/javascript', ...${JSON.stringify(compressedJS)}, true)
try { await import(url) } finally { URL.revokeObjectURL(url) }
`

// Resolve both the app's relative fetches and Three's Request objects, scoped
// to our modules. Keep blob: URLs and other user-supplied resources intact.
const prelude = `
const alphabet85 = ${JSON.stringify(alphabet85)}
${decode85}
async function unpackURL(mime, text, size, compressed) {
  let blob = new Blob([decode85(text, size)], { type: mime })
  if (compressed) {
    const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'))
    blob = await new Response(stream, { headers: { 'Content-Type': mime } }).blob()
  }
  return URL.createObjectURL(blob)
}
const embeddedFiles = new Map(await Promise.all(${JSON.stringify(assets)}.map(async ([name, ...asset]) => {
  return [new URL(name, document.baseURI).href, await unpackURL(...asset)]
})))
const embeddedURL = path => embeddedFiles.get(new URL(path, document.baseURI).href)
window.meridianResource = embeddedURL
const fetch = window.meridianFetch = (input, init) => globalThis.fetch(
  embeddedURL(input instanceof Request ? input.url : input) || input, init)
const exampleLink = document.querySelector('a[download]')
exampleLink.href = embeddedURL('mobile.json')
exampleLink.download = 'mobile.json'
const creditsURL = async name => URL.createObjectURL(await (await fetch(name)).blob())
const creditsLink = document.querySelector('#sources-panel a[href$="credits.txt"]')
creditsURL('london/credits.txt').then(url => creditsLink.href = url)
const licenses = document.createElement('a')
licenses.textContent = 'Third-party notices'
licenses.target = '_blank'
creditsURL('third-party.txt').then(url => { licenses.href = url; const notices = document.querySelector('#sources-panel a[href$="third-party.txt"]'); if (notices) notices.href = url })
document.querySelector('#settingsPanel').append(licenses);
`
html = html
  .replaceAll('./mark.svg', uri('mark.svg', 'image/svg+xml'))
  .replace(cssTag, () => '<style>' + css + '</style>')
  .replace(
    jsTag,
    () =>
      importMap +
      '<script type="module">' +
      prelude +
      boot +
      '\n</script>',
  )
const size = Buffer.byteLength(html)
if (size >= 24 * 1024 * 1024) throw Error('Offline HTML exceeds 24 MiB (' + size + ' bytes)')
writeFileSync(output, html)
console.log('Wrote', output, size, 'bytes')
