// Drift uses shared lexical state across its handwritten JS and its generated
// design tables. Keep one scope per visit and ship it as a lazy ES module.
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { roomBand } from './drift-sound.mjs'
const dir = fileURLToPath(new URL('../src/expedition/', import.meta.url))
const read = (path) => readFileSync(dir + path, 'utf8')
const soundDir = fileURLToPath(new URL('../src/worlds/drift-sound/', import.meta.url))
const driftSoundSource = () => [readFileSync(soundDir + 'audio.js', 'utf8'), roomBand(), readFileSync(soundDir + 'venue.js', 'utf8')].join('\n')
export function assembleTitan() {
  const head = read('head.html')
  const styles = head
    .match(/<style>([\s\S]*?)<\/style>/)[1]
    .replaceAll(':root', ':host')
    .replace(/\bhtml\b/g, ':host')
    .replace(/\bbody\b/g, '.city')
  const html =
    '<style>' +
    styles +
    read('goose.css') +
    '</style><div class="city">' +
    head.slice(head.indexOf('<canvas id="c"')) +
    '</div>'
  const shaders = {}
  for (const file of ['common', 'scene', 'rooms-off', 'rooms', 'space', 'post', 'phys', 'compact'])
    shaders['wgsl-' + file] = read(file + '.wgsl')
  shaders['wgsl-common'] += read('gen/design.wgsl')
  for (const path of readdirSync(dir + 'rooms').filter((x) => x.endsWith('.wgsl')))
    shaders['wgsl-room-' + path.slice(0, -5)] = read('rooms/' + path)
  const js = (files) =>
    files
      .split(' ')
      .map((file) => read(file + '.js'))
      .join('\n')
  return [
    'export const html = ' + JSON.stringify(html),
    'const shaders = ' + JSON.stringify(shaders),
    'export function mount(bridge) {',
    'const {document,window,location,addEventListener,setTimeout,setInterval,requestAnimationFrame} = bridge;',
    js('tables gen/design world titan'),
    // Drift's sound, shared with #titancity: src/worlds/drift-sound/ (docs/titan-world-20261214.md 11.13.7)
    driftSoundSource(),
    'const PLACES_BAKED = ' + JSON.stringify(JSON.parse(read('places.json'))) + ';',
    js('tales heads feel map pick assist guide life morse host worldtools main goose'),
    '}',
  ].join('\n')
}

const fileName = 'titan/expedition.js'
export function titanPlugin() {
  return {
    name: 'lucid-goose-drift-city',
    configureServer(server) {
      server.middlewares.use('/' + fileName, (_, res) => {
        res.setHeader('Content-Type', 'text/javascript')
        res.end(assembleTitan())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: assembleTitan() })
    },
  }
}
