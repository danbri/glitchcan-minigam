// The new knobs are off by default: the live voice must be byte-identical to a reference checkout.   node offcheck.mjs <repo A> <repo B>
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
const h = []
for (const r of process.argv.slice(2, 4)) {
  const { renderText } = await import(pathToFileURL(r + '/geckopeach/tools/render.mjs').href)
  h.push(['man', 'woman', 'boy', 'girl'].map((v) => createHash('md5').update(Buffer.from(renderText('The little city was ready, and a better idea came later.', v, 48000, { seed: 7 }).audio.buffer)).digest('hex')).join(' '))
}
console.log(h[0] === h[1] ? 'IDENTICAL' : 'DIFFERENT', h)
