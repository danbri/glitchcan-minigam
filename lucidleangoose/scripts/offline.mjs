// npm run build && node scripts/offline.mjs [output.html]
// Pack the Vite production bundle for local file:// use, including its data and fonts.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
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
  'titan/CREDITS.md',
  'magpie/CREDITS.txt',
  'magpie/splatweb/third_party/ATTRIBUTION.md',
  'magpie/splatweb/third_party/Apache-2.0.txt',
]
const assets = Object.entries(resources).map(([name, mime]) => {
  let bytes = read(name)
  if (name === 'titan/expedition.js') bytes = Buffer.from(expedition(bytes.toString()))
  if (name === 'third-party.txt')
    bytes = Buffer.from(notices.map((file) => read(file).toString()).join('\n\n'))
  // The shared LAM skin and large text tables compress well. Leave packed
  // offsets, media and the already-gzipped London tile streams byte-exact.
  if ((bytes.length > 100000 && /\.(js|mjs|json|geojson|glb)$/.test(name)) || name.startsWith('terrain/')) {
    const gzip = gzipSync(bytes, { level: 9 })
    if (gzip.length < bytes.length * 0.9) return [name, dataURL(gzip, 'application/gzip'), mime]
  }
  return [name, dataURL(bytes, mime)]
})
for (const film of films) {
  const name = 'docs/studies/picture-house/' + thumbnail(film)
  assets.push([name, dataURL(readFileSync(new URL('../' + name, import.meta.url)), 'image/webp')])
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
const compressedJS = dataURL(gzipSync(fetchPrelude + chunks[0].code, { level:9 }), 'application/gzip')
const boot = `
const response = await globalThis.fetch('${compressedJS}')
const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
const url = URL.createObjectURL(await new Response(stream, { headers: { 'Content-Type':'text/javascript' } }).blob())
try { await import(url) } finally { URL.revokeObjectURL(url) }
`

// Resolve both the app's relative fetches and Three's Request objects, scoped
// to our modules. Keep blob: URLs and other user-supplied resources intact.
const prelude = `
const embeddedFiles = new Map(await Promise.all(${JSON.stringify(assets)}.map(async ([name, data, mime]) => {
  if (mime) {
    const compressed = await globalThis.fetch(data)
    const stream = compressed.body.pipeThrough(new DecompressionStream('gzip'))
    const blob = await new Response(stream, { headers: { 'Content-Type': mime } }).blob()
    data = URL.createObjectURL(blob)
  }
  return [new URL(name, document.baseURI).href, data]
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
