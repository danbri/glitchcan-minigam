// The files of the voice as modules, so that a bundler, a CDN and Node load them in the same way: import().
// 'asset/...' names are resolved by build.mjs to files beside dist/index.js.
import { unpackWords } from './words.js'

const bytes = (b64) => {
  const s = atob(b64)
  const u = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i)
  return u.buffer
}
const FILES = {
  'data/net-man3.bin': () => import('asset/net-man3.js').then((m) => bytes(m.default)),
  'data/net-voices.bin': () => import('asset/net-voices.js').then((m) => bytes(m.default)),
  'data/prosody-man.json': () => import('asset/prosody.js').then((m) => JSON.parse(m.default)),
  'data/vowels.json': () => import('asset/vowels.js').then((m) => JSON.parse(m.default)),
  'data/cmudict.txt': () => import('asset/words.js').then((m) => unpackWords(m.default)),
}
// In place of the get() of net-player.js: (name of a file, kind) -> promise of its content.
export const get = async (name) => {
  const f = FILES[name.split('?')[0]]
  if (!f) throw new Error('geckospeach: the package has no file ' + name)
  return f()
}

const urls = new WeakMap() // audio context -> address that the page gave
export const useWorklet = (ctx, url) => url && urls.set(ctx, url)
const added = new WeakMap() // audio context -> promise: a second voice in the same context uses the same worklet
export function addWorklet(ctx) {
  if (!added.has(ctx)) {
    const p = load(ctx)
    added.set(ctx, p)
    p.catch(() => added.delete(ctx))
  }
  return added.get(ctx)
}
// A worklet from another origin is not permitted, so its code comes as text and goes in through a blob.
async function load(ctx) {
  if (urls.has(ctx)) return ctx.audioWorklet.addModule(urls.get(ctx))
  const { default: code } = await import('asset/worklet-code.js')
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}
