// Builds dist/ from the files in ../../geckopeach (src/ and data/), which stay the one source. Run again when they change:
//   npm ci && npm run build
// It stops with an error if net-player.js no longer has one of the three places that the package replaces.
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { packWords } from './src/words.js'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const gecko = (p) => here('../../geckopeach/' + p)
const { name, version } = JSON.parse(readFileSync(here('package.json')))
const banner = `/*! ${name} ${version} | Apache-2.0 | third-party notices: NOTICE in the package */`

// What the page's player gets from its own address, the package gets from modules.
const REPLACE = [
  [/^const base = new URL\(.*$/gm, ''],
  [/^const get = .*fetch\(.*$/gm, `import { get, addWorklet } from ${JSON.stringify(here('src/assets.js'))}`],
  [/ctx\.audioWorklet\.addModule\(new URL\('\.\/net-worklet\.js(?:\?v=\w+)?', import\.meta\.url\)\)/g, 'addWorklet(ctx)'],
]
const sources = {
  name: 'sources',
  setup(b) {
    b.onResolve({ filter: /^asset\// }, (a) => ({ path: './' + a.path.slice(6), external: true }))
    b.onResolve({ filter: /^gecko\// }, (a) => ({ path: gecko('src/' + a.path.slice(6)) }))
    // '?v=...' is for the cache of the page. Without it each module is here one time.
    b.onResolve({ filter: /^\.\/.*\.js\?/ }, (a) => ({ path: gecko('src/' + a.path.slice(2).split('?')[0]) }))
    b.onLoad({ filter: /geckopeach\/src\/net-player\.js$/ }, (a) => {
      let s = readFileSync(a.path, 'utf8')
      for (const [from, to] of REPLACE) {
        const n = (s.match(from) || []).length
        if (n !== 1) throw new Error(`net-player.js changed: ${n} places for ${from}; correct REPLACE in build.mjs`)
        s = s.replace(from, () => to)
      }
      if (/import\.meta|fetch\(/.test(s)) throw new Error('net-player.js loads one more file; add it to src/assets.js')
      return { contents: s, loader: 'js' }
    })
  },
}
const bundle = async (entry, format) => {
  const r = await build({ entryPoints: [entry], bundle: true, minify: true, format, target: 'es2022', charset: 'utf8', legalComments: 'none', banner: { js: banner }, plugins: [sources], write: false, logLevel: 'warning' })
  return r.outputFiles[0].text
}

const dist = here('dist/')
rmSync(dist, { recursive: true, force: true })
mkdirSync(dist)
const put = (f, s) => writeFileSync(dist + f, s)
const text = (s) => `${banner}\nexport default ${JSON.stringify(s)}\n`

const worklet = await bundle(gecko('src/net-worklet.js'), 'iife')
put('index.js', await bundle(here('src/index.js'), 'esm'))
put('worklet.js', worklet)
put('worklet-code.js', text(worklet))
for (const f of ['net-man3', 'net-voices']) put(f + '.js', text(readFileSync(gecko(`data/${f}.bin`)).toString('base64')))
for (const [f, d] of [['prosody.js', 'prosody-man.json'], ['vowels.js', 'vowels.json']]) put(f, text(JSON.stringify(JSON.parse(readFileSync(gecko('data/' + d))))))
put('words.js', `${banner}\nexport default \`${packWords(readFileSync(gecko('data/cmudict.txt'), 'utf8'))}\`\n`) // no character of it needs an escape: words.js
copyFileSync(here('src/index.d.ts'), dist + 'index.d.ts')

let raw = 0
let gz = 0
for (const f of readdirSync(dist)) {
  const b = readFileSync(dist + f)
  const z = gzipSync(b, { level: 9 }).length
  raw += b.length
  gz += z
  console.log(f.padEnd(18), String(b.length).padStart(9), String(z).padStart(9))
}
console.log('bytes, gzip'.padEnd(18), String(raw).padStart(9), String(gz).padStart(9))
