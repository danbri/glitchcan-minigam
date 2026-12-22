// Fingerprint of every voice and backend: md5 of the float samples of 3 sentences and a song. node same.mjs > a.txt; diff after a change.
import { createHash } from 'node:crypto'
import { renderText, renderSong, TEST_SONG } from '../../tools/render.mjs'
const T = ['The quick brown fox jumps over the lazy dog, then he hides fifty big cats.', 'She sells sea shells. Judge the young thing!', 'Many men ran in an onion moon, oil and rhythm.']
for (const v of (process.argv[2] || 'man,woman,boy,girl').split(','))
  for (const b of ['tube', 'formant', 'hybrid']) {
    const h = createHash('md5')
    for (const t of T) { const a = renderText(t, v, 48000, { backend: b }).audio; h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)) }
    if (b === 'tube') { const a = renderSong(TEST_SONG, v).audio; h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)) }
    console.log(v, b, h.digest('hex'))
  }
