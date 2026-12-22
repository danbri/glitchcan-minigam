// Render hashes, to prove that a source change is neutral:  node hash.mjs <repo root> [voices] > hashes.json
// 20 sentences (12 CMU ARCTIC prompts of the men study, 8 written ones: every phone, stop clusters, questions, "a", digits), seed 7,
// 48 kHz; md5 of the raw Float32 samples. hash.mjs --cmp a.json b.json compares two files (exit 1 on a difference).
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
const a = process.argv.slice(2)
if (a[0] === '--cmp') {
  const [x, y] = a.slice(1, 3).map((f) => JSON.parse(readFileSync(f, 'utf8')))
  let bad = 0
  for (const v in x) { const d = x[v].filter((h, i) => h !== y[v]?.[i]).length; bad += d; console.log(v, x[v].length, 'sentences,', d, 'differ') }
  process.exit(bad ? 1 : 0)
}
const root = resolve(a[0])
const here = new URL('.', import.meta.url).pathname
const S = JSON.parse(readFileSync(join(here, '../../men-20261222/sentences.json'), 'utf8'))
const txt = (Array.isArray(S) ? S : Object.values(S)).map((x) => x.text || x).filter((x) => typeof x === 'string').slice(30, 42)
export const texts = [...txt, 'The quick brown fox jumps over the lazy dog.', 'She sells sea shells, then he hides fifty big cats.', 'Measure the azure hinge, judge the young thing!',
  'Why? Oil, ahoy, rhythm, vision.', 'We met by the lake, and he sat down on a ready seat.', 'Did you put a big bag back in the red car?', 'A yellow lorry will roll slowly westward all year.', 'Will Wally win a quarter, or lose a dollar?']
const { renderText } = await import(join(root, 'geckopeach/tools/render.mjs'))
const out = {}
for (const v of (a[1] || 'man,woman,boy,girl').split(',')) out[v] = texts.map((t) => { const x = renderText(t, v, 48000, { seed: 7 }).audio; return createHash('md5').update(Buffer.from(x.buffer, x.byteOffset, x.byteLength)).digest('hex').slice(0, 12) })
console.log(JSON.stringify(out))
